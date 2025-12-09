"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { generateAIInsights } from "./dashboard";

export async function updateUser(data) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  try {
    const result = await db.$transaction(
      async (tx) => {
        // Check if we already have insights for this industry
        let industryInsight = await tx.industryInsight.findUnique({
          where: {
            industry: data.industry,
          },
        });

        // If not, create them (using Gemini if possible, otherwise fallback)
        if (!industryInsight) {
          let insights = null;

          try {
            // This may fail because of model / API issues
            insights = await generateAIInsights(data.industry);
          } catch (geminiError) {
            console.error(
              "Gemini failed while generating insights (continuing without AI):",
              geminiError.message
            );
          }

          // Fallback values that match your Prisma schema fields
          const fallbackInsights = {
            growthRate: 0,            // Float
            demandLevel: "Unknown",   // String
            marketOutlook: "Unknown", // String
            salaryRanges: [],         // Json[] or similar
            topSkills: [],            // String[]
            keyTrends: [],            // String[]
            recommendedSkills: [],    // String[]
          };

          industryInsight = await tx.industryInsight.create({
            data: {
              industry: data.industry,
              // If Gemini returned something structured, merge it over the fallback.
              // If not, just use fallback.
              ...(insights ?? fallbackInsights),
              nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          });
        }

        // Update the user itself
        const updatedUser = await tx.user.update({
          where: {
            id: user.id,
          },
          data: {
            industry: data.industry,
            experience: data.experience,
            bio: data.bio,
            skills: data.skills,
          },
        });

        return { updatedUser, industryInsight };
      },
      {
        timeout: 10000,
      }
    );

    revalidatePath("/");
    revalidatePath("/dashboard");

    return result.updatedUser;
  } catch (error) {
    console.error("Error updating user and industry:", error.message);
    throw new Error("Failed to update profile");
  }
}

export async function getUserOnboardingStatus() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  try {
    const minimalUser = await db.user.findUnique({
      where: {
        clerkUserId: userId,
      },
      select: {
        industry: true,
      },
    });

    return {
      isOnboarded: !!minimalUser?.industry,
    };
  } catch (error) {
    console.error("Error checking onboarding status:", error);
    throw new Error("Failed to check onboarding status");
  }
}
