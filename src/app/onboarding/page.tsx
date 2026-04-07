"use client";

import { useState, useRef, useEffect } from "react";
import { createBusiness } from "./actions";

type Message = {
  role: "assistant" | "user";
  content: string;
};

type Answers = {
  name: string;
  type: string;
  locationName: string;
  address: string;
};

type Step = {
  key: keyof Answers;
  question: string;
  validate?: (val: string) => string | null;
};

const STEPS: Step[] = [
  {
    key: "name",
    question: "What's the name of your business?",
    validate: (v) => (v.trim().length < 2 ? "Please enter a valid business name." : null),
  },
  {
    key: "type",
    question:
      "What type of business is it? (e.g. café, bakery, bar, restaurant, retail — or describe it in your own words)",
  },
  {
    key: "locationName",
    question: "Great! What would you call your main location? (e.g. \"Main Street\", \"City Store\")",
    validate: (v) => (v.trim().length < 1 ? "Please enter a location name." : null),
  },
  {
    key: "address",
    question:
      "And what's the address? (You can skip this by typing \"skip\" and add it later.)",
  },
];

const GREETING: Message = {
  role: "assistant",
  content:
    "Hey! 👋 Welcome to POS Revolution. I'm going to help you set up your business — just answer a few quick questions and you'll be ready to go.\n\nWhat's the name of your business?",
};

function normaliseType(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("café") || lower.includes("cafe") || lower.includes("coffee")) return "cafe";
  if (lower.includes("baker")) return "bakery";
  if (lower.includes("bar") || lower.includes("pub")) return "bar";
  if (lower.includes("restaurant") || lower.includes("diner") || lower.includes("bistro")) return "restaurant";
  if (lower.includes("retail") || lower.includes("shop") || lower.includes("store")) return "retail";
  return "other";
}

const FOLLOW_UPS: Record<keyof Answers, (val: string) => string> = {
  name: (v) => `Love it — "${v}" sounds great! What type of business is it? (e.g. café, bakery, bar, restaurant, retail — or just describe it)`,
  type: (v) => `Got it, a ${v}! What would you call your main location? (e.g. "Main Street", "City Store")`,
  locationName: (v) => `Perfect. And what's the address for ${v}? (Type "skip" if you'd rather add it later.)`,
  address: () => "",
};

export default function OnboardingPage() {
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  async function send() {
    const text = input.trim();
    if (!text || submitting || thinking) return;

    const step = STEPS[stepIndex];

    // Validate
    if (step.validate) {
      const err = step.validate(text);
      if (err) { setError(err); return; }
    }

    setError("");
    setInput("");

    // Add user message
    const userMsg: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);

    // Store answer
    const value = step.key === "address" && text.toLowerCase() === "skip" ? "" : text;
    const newAnswers = { ...answers, [step.key]: value };
    setAnswers(newAnswers);

    const nextIndex = stepIndex + 1;

    if (nextIndex < STEPS.length) {
      // Show "thinking" then reply
      setThinking(true);
      await delay(600);
      setThinking(false);

      const followUp = FOLLOW_UPS[step.key](value);
      setMessages((prev) => [...prev, { role: "assistant", content: followUp }]);
      setStepIndex(nextIndex);
    } else {
      // All done — create the business
      setThinking(true);
      await delay(700);
      setThinking(false);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "That's everything I need! Setting up your business now… ✨",
        },
      ]);

      setSubmitting(true);
      const formData = new FormData();
      formData.set("name", newAnswers.name!);
      formData.set("type", normaliseType(newAnswers.type!));
      formData.set("locationName", newAnswers.locationName!);
      formData.set("address", newAnswers.address ?? "");

      const result = await createBusiness({}, formData);
      if (result?.error) {
        setError(result.error);
        setSubmitting(false);
      }
      // On success createBusiness redirects to /dashboard
    }

    inputRef.current?.focus();
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <main className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 shrink-0">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
            POS Revolution
          </p>
          <h1 className="text-base font-semibold text-gray-900 mt-0.5">
            Business Setup
          </h1>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-black text-white rounded-br-sm"
                    : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {(thinking || submitting) && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm shadow-sm px-4 py-3">
                <div className="flex gap-1 items-center h-4">
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-200 px-4 py-4 shrink-0">
        <div className="max-w-2xl mx-auto">
          {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              disabled={submitting || thinking}
              placeholder="Type your answer…"
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent disabled:opacity-50"
              autoFocus
            />
            <button
              onClick={send}
              disabled={!input.trim() || submitting || thinking}
              className="px-5 py-2.5 bg-black text-white text-sm font-medium rounded-xl hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
