"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

// 🔹 Reuse Groq helper style
async function callGroq(prompt, systemPrompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content:
            systemPrompt ??
            "You are an expert resume writer. Improve the user's content clearly and professionally.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.4,
      max_tokens: 512,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    console.error("Groq API error (resume):", data);
    throw new Error(data.error?.message || "Groq API request failed");
  }

  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned empty response");

  return text.trim();
}

export async function saveResume(content) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  try {
    const resume = await db.resume.upsert({
      where: {
        userId: user.id,
      },
      update: {
        content,
      },
      create: {
        userId: user.id,
        content,
      },
    });

    revalidatePath("/resume");
    return resume;
  } catch (error) {
    console.error("Error saving resume:", error);
    throw new Error("Failed to save resume");
  }
}

export async function getResume() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  return await db.resume.findUnique({
    where: {
      userId: user.id,
    },
  });
}

export async function improveWithAI({ current, type }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    include: {
      industryInsight: true,
    },
  });

  if (!user) throw new Error("User not found");

  const prompt = `
As an expert resume writer, improve the following ${type} description for a ${
    user.industry || "software development"
  } professional.

Current content:
"${current}"

Requirements:
1. Use strong action verbs.
2. Include metrics and results where possible.
3. Highlight relevant technical skills.
4. Keep it concise but detailed (2–4 lines).
5. Focus on achievements over responsibilities.
6. Use industry-specific keywords when relevant.
Return ONLY the improved text, no explanations.
`;

  try {
    const improvedContent = await callGroq(
      prompt,
      "You are an expert resume-writing assistant. Return only improved resume text, no extra commentary."
    );
    return improvedContent;
  } catch (error) {
    console.error("Error improving content with Groq:", error);
    throw new Error("Failed to improve content");
  }
}
