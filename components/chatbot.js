"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";

export default function Chatbot() {
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([
        {
            id: 1,
            from: "bot",
            text: "Hey, I'm your SENSai career coach. Ask me anything about jobs, resumes, or interviews!",
        },
    ]);

    const messagesRef = useRef(null);

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        const container = messagesRef.current;
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    }, [messages]);

    const sendMessage = async (textFromSuggestion) => {
        const text = (textFromSuggestion || input).trim();
        if (!text) return;

        const userMessage = { id: Date.now(), from: "user", text };
        setMessages((prev) => [...prev, userMessage]);
        setInput("");

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: text }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                const errorReply = data?.error
                    ? `Server error: ${data.error}`
                    : "The AI backend returned an unknown error.";
                setMessages((prev) => [
                    ...prev,
                    { id: Date.now() + 1, from: "bot", text: errorReply },
                ]);
                return;
            }

            const replyText =
                data?.reply ||
                "I couldn't generate a proper response this time, please try again.";

            setMessages((prev) => [
                ...prev,
                { id: Date.now() + 1, from: "bot", text: replyText },
            ]);
        } catch (err) {
            console.error("Frontend fetch error:", err);
            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now() + 2,
                    from: "bot",
                    text:
                        "Network error calling /api/chat. Check your terminal logs for details.",
                },
            ]);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <>
            {/* Floating toggle button */}
            <button
                onClick={() => setOpen((o) => !o)}
                className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full border border-slate-700/70 bg-gradient-to-br from-slate-900 via-slate-950 to-black px-4 py-2 text-sm font-semibold text-slate-100 shadow-[0_18px_45px_rgba(0,0,0,0.8)] backdrop-blur-md hover:scale-[1.02] hover:border-sky-400/80 hover:shadow-[0_22px_55px_rgba(0,0,0,1)] transition"
            >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-500">
                    <MessageCircle className="h-4 w-4 text-white" />
                </span>
                <span className="hidden sm:inline tracking-wide uppercase text-[11px]">
                    AI Career Coach
                </span>
            </button>

            {/* Chat panel */}
            {open && (
                <div className="fixed bottom-24 right-4 z-50 w-[320px] sm:w-[380px] max-h-[520px] overflow-hidden rounded-2xl border border-slate-700/80 bg-gradient-to-b from-slate-950/95 via-slate-950 to-black shadow-[0_26px_60px_rgba(0,0,0,0.95)] flex flex-col">
                    {/* Minimal top bar with only close button */}
                    <div className="flex justify-end px-2 pt-2">
                        <button
                            onClick={() => setOpen(false)}
                            className="rounded-full p-1 text-slate-400 hover:bg-slate-800/80 hover:text-slate-100"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Messages */}
                    <div
                        ref={messagesRef}
                        className="flex-1 space-y-2 overflow-y-auto bg-gradient-to-b from-slate-950/90 via-slate-950 to-black px-3 pb-3 pt-1 text-[13px] text-slate-100"

                    >
                        {messages.map((m) => (
                            <div
                                key={m.id}
                                className={`flex ${m.from === "user" ? "justify-end" : "justify-start"
                                    }`}
                            >
                                {m.from === "bot" && (
                                    <div className="mr-2 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-500 text-[10px] font-bold">
                                        AI
                                    </div>
                                )}
                                <div
                                    className={`max-w-[80%] rounded-2xl px-3 py-2 leading-snug ${m.from === "user"
                                            ? "rounded-br-sm bg-gradient-to-tr from-emerald-500 to-emerald-400 text-emerald-50"
                                            : "bg-slate-900/90 text-slate-100 border border-slate-700/80"
                                        }`}
                                >
                                    {m.text}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Input */}
                    <div className="flex items-center gap-2 border-t border-slate-800/80 bg-slate-950/95 px-3 py-2">
                        <textarea
                            rows={1}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask something"
                            className="max-h-20 flex-1 resize-none rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-[13px] text-slate-100 outline-none placeholder:text-slate-500"
                        />
                        <button
                            onClick={() => sendMessage()}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-sky-500 via-indigo-500 to-violet-500 text-white shadow-[0_10px_25px_rgba(37,99,235,0.7)] hover:scale-[1.03] transition"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
