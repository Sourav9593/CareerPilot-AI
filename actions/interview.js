// "use server";

// import { db } from "@/lib/prisma";
// import { auth } from "@clerk/nextjs/server";
// import { GoogleGenerativeAI } from "@google/generative-ai";

// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// // Use a model that is available in Google AI Studio free tier.
// // These are stable names in the current SDK.
// const model = genAI.getGenerativeModel({
//   model: "gemini-1.5-flash", // or "gemini-1.5-pro" if your key supports it
// });

// // Simple fallback quiz (10 Qs) if Gemini fails
// const FALLBACK_QUIZ = [
//   {
//     question: "What does HTTP stand for?",
//     options: [
//       "HyperText Transfer Protocol",
//       "Hyperlink Transfer Protocol",
//       "HighText Transfer Process",
//       "Hyperlink Text Process",
//     ],
//     correctAnswer: "HyperText Transfer Protocol",
//     explanation:
//       "HTTP stands for HyperText Transfer Protocol and is used for communication between web browsers and servers.",
//   },
//   {
//     question: "Which of these is a JavaScript framework?",
//     options: ["Laravel", "Django", "React", "Spring"],
//     correctAnswer: "React",
//     explanation:
//       "React is a popular JavaScript library for building user interfaces.",
//   },
//   {
//     question: "Which SQL command is used to retrieve data?",
//     options: ["INSERT", "SELECT", "UPDATE", "DELETE"],
//     correctAnswer: "SELECT",
//     explanation:
//       "SELECT is used to fetch data from one or more tables in a database.",
//   },
//   {
//     question: "What does CSS mainly control?",
//     options: [
//       "Structure of the page",
//       "Styling and layout",
//       "Database connections",
//       "API routes",
//     ],
//     correctAnswer: "Styling and layout",
//     explanation:
//       "CSS is used for styling and layout of HTML elements on a web page.",
//   },
//   {
//     question: "Which data structure uses FIFO (First In, First Out)?",
//     options: ["Stack", "Queue", "Tree", "Graph"],
//     correctAnswer: "Queue",
//     explanation: "A queue processes elements in a First In, First Out order.",
//   },
//   {
//     question: "Which HTTP status code means 'Not Found'?",
//     options: ["200", "301", "404", "500"],
//     correctAnswer: "404",
//     explanation:
//       "404 Not Found indicates that the server cannot find the requested resource.",
//   },
//   {
//     question: "In Git, which command creates a local copy of a remote repo?",
//     options: ["git init", "git fork", "git clone", "git pull"],
//     correctAnswer: "git clone",
//     explanation:
//       "git clone is used to copy a remote repository to your local machine.",
//   },
//   {
//     question: "Which of these is NOT a primitive data type in JavaScript?",
//     options: ["String", "Boolean", "Object", "Number"],
//     correctAnswer: "Object",
//     explanation:
//       "Object is a reference type, while String, Boolean and Number are primitive.",
//   },
//   {
//     question: "Which keyword is used to create a constant in JavaScript?",
//     options: ["let", "var", "const", "static"],
//     correctAnswer: "const",
//     explanation:
//       "const is used to declare a constant whose value cannot be reassigned.",
//   },
//   {
//     question: "Which of the following best describes REST APIs?",
//     options: [
//       "A messaging protocol",
//       "A database query language",
//       "An architectural style for designing networked applications",
//       "A front-end framework",
//     ],
//     correctAnswer: "An architectural style for designing networked applications",
//     explanation:
//       "REST is an architectural style for designing scalable web services.",
//   },
// ];

// export async function generateQuiz() {
//   const { userId } = await auth();
//   if (!userId) throw new Error("Unauthorized");

//   const user = await db.user.findUnique({
//     where: { clerkUserId: userId },
//     select: {
//       industry: true,
//       skills: true,
//     },
//   });

//   if (!user) throw new Error("User not found");

//   const prompt = `
// Generate 10 technical interview questions for a ${user.industry || "software development"} professional${
//     user.skills?.length ? ` with expertise in ${user.skills.join(", ")}` : ""
//   }.
// Each question MUST be multiple choice with 4 options.

// Return ONLY valid JSON in exactly this format, no extra text, no comments:

// {
//   "questions": [
//     {
//       "question": "string",
//       "options": ["string", "string", "string", "string"],
//       "correctAnswer": "string",
//       "explanation": "string"
//     }
//   ]
// }
// `;

//   try {
//     // Call Gemini
//     const result = await model.generateContent(prompt);
//     const response = result.response;
//     const text = response.text();

//     // Strip code fences and try to isolate the JSON object
//     let cleaned = text
//       .replace(/```(?:json)?/gi, "")
//       .replace(/```/g, "")
//       .trim();

//     // If Gemini added any surrounding text, grab from first "{" to last "}"
//     const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
//     if (jsonMatch) {
//       cleaned = jsonMatch[0];
//     }

//     const quiz = JSON.parse(cleaned);

//     if (!quiz.questions || !Array.isArray(quiz.questions)) {
//       throw new Error("Invalid quiz format from Gemini");
//     }

//     return quiz.questions;
//   } catch (error) {
//     console.error(
//       "Gemini failed while generating quiz (using fallback questions):",
//       error
//     );
//     // Return our static quiz instead of throwing
//     return FALLBACK_QUIZ;
//   }
// }


// export async function saveQuizResult(questions, answers, score) {
//   const { userId } = await auth();
//   if (!userId) throw new Error("Unauthorized");

//   const user = await db.user.findUnique({
//     where: { clerkUserId: userId },
//   });

//   if (!user) throw new Error("User not found");

//   const questionResults = questions.map((q, index) => ({
//     question: q.question,
//     answer: q.correctAnswer,
//     userAnswer: answers[index],
//     isCorrect: q.correctAnswer === answers[index],
//     explanation: q.explanation,
//   }));

//   // Get wrong answers
//   const wrongAnswers = questionResults.filter((q) => !q.isCorrect);

//   // Only generate improvement tips if there are wrong answers
//   let improvementTip = null;

//   if (wrongAnswers.length > 0) {
//     const wrongQuestionsText = wrongAnswers
//       .map(
//         (q) =>
//           `Question: "${q.question}"\nCorrect Answer: "${q.answer}"\nUser Answer: "${q.userAnswer}"`
//       )
//       .join("\n\n");

//     const improvementPrompt = `
// The user got the following ${user.industry} technical interview questions wrong:

// ${wrongQuestionsText}

// Based on these mistakes, provide a concise, specific improvement tip.
// Focus on the knowledge gaps revealed by these wrong answers.
// Keep the response under 2 sentences and make it encouraging.
// Don't explicitly mention the mistakes, instead focus on what to learn/practice.
// `;

//     try {
//       const tipResult = await model.generateContent(improvementPrompt);
//       improvementTip = tipResult.response.text().trim();
//       console.log("Improvement tip:", improvementTip);
//     } catch (error) {
//       console.error("Error generating improvement tip:", error);
//       // Continue without improvement tip if generation fails
//     }
//   }

//   try {
//     const assessment = await db.assessment.create({
//       data: {
//         userId: user.id,
//         quizScore: score,
//         questions: questionResults,
//         category: "Technical",
//         improvementTip,
//       },
//     });

//     return assessment;
//   } catch (error) {
//     console.error("Error saving quiz result:", error);
//     throw new Error("Failed to save quiz result");
//   }
// }

// export async function getAssessments() {
//   const { userId } = await auth();
//   if (!userId) throw new Error("Unauthorized");

//   const user = await db.user.findUnique({
//     where: { clerkUserId: userId },
//   });

//   if (!user) throw new Error("User not found");

//   try {
//     const assessments = await db.assessment.findMany({
//       where: {
//         userId: user.id,
//       },
//       orderBy: {
//         createdAt: "asc",
//       },
//     });

//     return assessments;
//   } catch (error) {
//     console.error("Error fetching assessments:", error);
//     throw new Error("Failed to fetch assessments");
//   }
// }



"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import JSON5 from "json5";

// 🔹 Helper: call Groq chat API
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
      model: "llama-3.1-8b-instant", // or another active Groq model
      messages: [
        {
          role: "system",
          content:
            systemPrompt ??
            "You are SENSai, an AI career assessment generator. Follow the user's instructions exactly.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 1024,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    console.error("Groq API error:", data);
    throw new Error(data.error?.message || "Groq API request failed");
  }

  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned empty response");

  return text;
}

// Simple fallback quiz (10 Qs) if Groq fails
const FALLBACK_QUIZ = [
  {
    question: "What does HTTP stand for?",
    options: [
      "HyperText Transfer Protocol",
      "Hyperlink Transfer Protocol",
      "HighText Transfer Process",
      "Hyperlink Text Process",
    ],
    correctAnswer: "HyperText Transfer Protocol",
    explanation:
      "HTTP stands for HyperText Transfer Protocol and is used for communication between web browsers and servers.",
  },
  {
    question: "Which of these is a JavaScript framework?",
    options: ["Laravel", "Django", "React", "Spring"],
    correctAnswer: "React",
    explanation:
      "React is a popular JavaScript library for building user interfaces.",
  },
  {
    question: "Which SQL command is used to retrieve data?",
    options: ["INSERT", "SELECT", "UPDATE", "DELETE"],
    correctAnswer: "SELECT",
    explanation:
      "SELECT is used to fetch data from one or more tables in a database.",
  },
  {
    question: "What does CSS mainly control?",
    options: [
      "Structure of the page",
      "Styling and layout",
      "Database connections",
      "API routes",
    ],
    correctAnswer: "Styling and layout",
    explanation:
      "CSS is used for styling and layout of HTML elements on a web page.",
  },
  {
    question: "Which data structure uses FIFO (First In, First Out)?",
    options: ["Stack", "Queue", "Tree", "Graph"],
    correctAnswer: "Queue",
    explanation: "A queue processes elements in a First In, First Out order.",
  },
  {
    question: "Which HTTP status code means 'Not Found'?",
    options: ["200", "301", "404", "500"],
    correctAnswer: "404",
    explanation:
      "404 Not Found indicates that the server cannot find the requested resource.",
  },
  {
    question: "In Git, which command creates a local copy of a remote repo?",
    options: ["git init", "git fork", "git clone", "git pull"],
    correctAnswer: "git clone",
    explanation:
      "git clone is used to copy a remote repository to your local machine.",
  },
  {
    question: "Which of these is NOT a primitive data type in JavaScript?",
    options: ["String", "Boolean", "Object", "Number"],
    correctAnswer: "Object",
    explanation:
      "Object is a reference type, while String, Boolean and Number are primitive.",
  },
  {
    question: "Which keyword is used to create a constant in JavaScript?",
    options: ["let", "var", "const", "static"],
    correctAnswer: "const",
    explanation:
      "const is used to declare a constant whose value cannot be reassigned.",
  },
  {
    question: "Which of the following best describes REST APIs?",
    options: [
      "A messaging protocol",
      "A database query language",
      "An architectural style for designing networked applications",
      "A front-end framework",
    ],
    correctAnswer: "An architectural style for designing networked applications",
    explanation:
      "REST is an architectural style for designing scalable web services.",
  },
];

export async function generateQuiz() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: {
      industry: true,
      skills: true,
    },
  });

  if (!user) throw new Error("User not found");

  const prompt = `
Generate 10 technical interview questions for a ${
    user.industry || "software development"
  } professional${
    user.skills?.length ? ` with expertise in ${user.skills.join(", ")}` : ""
  }.

Each question MUST be multiple choice with exactly 4 options and one correct answer.

IMPORTANT OUTPUT FORMAT:

• Output ONLY 10 lines.
• Each line is ONE JSON object.
• No array, no commas between lines, no surrounding JSON.
• No extra text before or after the 10 lines.
• No markdown, no backticks.

Example of a single line:
{"question": "What is JavaScript?", "options": ["A","B","C","D"], "correctAnswer": "A", "explanation": "Short explanation here."}

Now generate ONLY the 10 JSON lines (one per line).
`;

  try {
    // Call Groq
    const text = await callGroq(
      prompt,
      "Return ONLY 10 lines, each line a valid JSON object. No markdown, no extra text."
    );

    console.log("Groq quiz raw response:", text);

    // Clean and split into lines
    const lines = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l); // remove empty lines

    const parsedQuestions = [];

    for (const line of lines) {
      try {
        // Parse each line as a JSON object (JSON5 is tolerant)
        const obj = JSON5.parse(line);

        if (obj && obj.question && Array.isArray(obj.options)) {
          parsedQuestions.push({
            question: obj.question,
            options: obj.options.slice(0, 4), // ensure max 4
            correctAnswer: obj.correctAnswer || obj.options[0] || "",
            explanation: obj.explanation || "",
          });
        } else {
          console.error("Line missing fields:", line, obj);
        }
      } catch (e) {
        console.error("Failed to parse quiz line from Groq:", line, e);
      }
    }

    // If nothing valid came from Groq, use fallback
    if (!parsedQuestions.length) {
      throw new Error("No valid quiz questions parsed from Groq response");
    }

    // If Groq gave more than 10, cut to 10
    return parsedQuestions.slice(0, 10);
  } catch (error) {
    console.error(
      "Groq failed while generating quiz (using fallback questions):",
      error
    );
    return FALLBACK_QUIZ;
  }
}


export async function saveQuizResult(questions, answers, score) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  const questionResults = questions.map((q, index) => ({
    question: q.question,
    answer: q.correctAnswer,
    userAnswer: answers[index],
    isCorrect: q.correctAnswer === answers[index],
    explanation: q.explanation,
  }));

  const wrongAnswers = questionResults.filter((q) => !q.isCorrect);

  let improvementTip = null;

  if (wrongAnswers.length > 0) {
    const wrongQuestionsText = wrongAnswers
      .map(
        (q) =>
          `Question: "${q.question}"\nCorrect Answer: "${q.answer}"\nUser Answer: "${q.userAnswer}"`
      )
      .join("\n\n");

    const improvementPrompt = `
The user got the following ${user.industry} technical interview questions wrong:

${wrongQuestionsText}

Based on these mistakes, provide a concise, specific improvement tip.
Focus on the knowledge gaps revealed by these wrong answers.
Keep the response under 2 sentences and make it encouraging.
Don't explicitly list the questions again, just say what to learn/practice.
`;

    try {
      const tipText = await callGroq(
        improvementPrompt,
        "You give short, encouraging learning tips in 1–2 sentences. No markdown, no bullets."
      );
      improvementTip = tipText.trim();
      console.log("Improvement tip:", improvementTip);
    } catch (error) {
      console.error("Error generating improvement tip with Groq:", error);
      // continue without tip
    }
  }

  try {
    const assessment = await db.assessment.create({
      data: {
        userId: user.id,
        quizScore: score,
        questions: questionResults,
        category: "Technical",
        improvementTip,
      },
    });

    return assessment;
  } catch (error) {
    console.error("Error saving quiz result:", error);
    throw new Error("Failed to save quiz result");
  }
}

export async function getAssessments() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  try {
    const assessments = await db.assessment.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return assessments;
  } catch (error) {
    console.error("Error fetching assessments:", error);
    throw new Error("Failed to fetch assessments");
  }
}
