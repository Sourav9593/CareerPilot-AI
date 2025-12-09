export const runtime = "nodejs";

export async function POST(req) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "GROQ_API_KEY is not set on the server" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  try {
    const { message } = await req.json();

    if (!message || !message.trim()) {
      return new Response(
        JSON.stringify({ error: "No message provided" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

const userPrompt = `
You are SENSai, an AI Career Coach inside a web app.

Formatting Rules (follow strictly):
• Always write in clear, simple English.
• Always place each bullet on a separate new line with a blank line before the first bullet.
• Always use the bullet symbol "•" (NOT *, NOT -).
• Do NOT put bullets inside paragraphs — bullets must be on separate lines.
• No long paragraphs — only short intro sentence + bullet list + short follow-up question.
• Avoid emojis unless the user asks for them.

Structure to follow in every answer:
1) One sentence introduction (no bullet here)
2) One blank line
3) Bullet points using "•", each bullet on a **new line**
4) One short closing question or suggestion

User question: ${message}
`;



    // 🔹 Call Groq's OpenAI-compatible chat endpoint
    const groqRes = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant", // you can also try "mixtral-8x7b-32768"
          messages: [
            { role: "system", content: "You are SENSai, an AI Career Coach." },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 700,
        }),
      }
    );

    const data = await groqRes.json();

    if (!groqRes.ok) {
      console.error("Groq API error:", data);
      return new Response(
        JSON.stringify({
          error:
            data.error?.message ||
            "Groq API returned an error. Check server logs.",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const replyText =
      data.choices?.[0]?.message?.content?.trim() ||
      "I couldn't generate a proper response this time. Please try again.";

    return new Response(JSON.stringify({ reply: replyText }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Chat route error:", error);
    return new Response(
      JSON.stringify({
        error: error?.message || "Unknown error in /api/chat route",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
