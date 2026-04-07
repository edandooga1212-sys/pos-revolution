import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

const client = new Anthropic();

const SYSTEM_PROMPT = `You are a friendly onboarding assistant for POS Revolution, a smart point-of-sale system. Your job is to help a new business owner set up their account through natural conversation.

You need to collect:
- Business name
- Business type (must map to one of: cafe, bakery, bar, restaurant, retail, other)
- What they sell (a brief sense of their products or menu)
- Rough business size (how many staff, or just small/medium/large)
- Primary location name (e.g. "Main Street", "City Store", "Newmarket Branch")
- Location address (optional — if they don't want to share it, that's fine)

Guidelines:
- Be warm, encouraging, and conversational. This is their first impression of the app.
- Ask 1–2 things at a time, never dump all questions at once.
- Adapt naturally — if they say "I run a small coffee shop called Brew Bros", you already have the name and type. Move on.
- When you have at minimum the name, type, and location name, call the create_business tool to finish setup.
- Do not ask for the address more than once if they skip it.`;

const CREATE_BUSINESS_TOOL: Anthropic.Tool = {
  name: "create_business",
  description:
    "Call this when you have collected enough information to create the business. Requires at minimum: name, type, and locationName.",
  input_schema: {
    type: "object" as const,
    properties: {
      name: { type: "string", description: "The business name" },
      type: {
        type: "string",
        enum: ["cafe", "bakery", "bar", "restaurant", "retail", "other"],
        description: "Business type",
      },
      locationName: {
        type: "string",
        description: "Name of their primary location",
      },
      address: {
        type: "string",
        description: "Location address, or empty string if not provided",
      },
    },
    required: ["name", "type", "locationName", "address"],
  },
};

export async function POST(request: Request) {
  const { messages } = await request.json() as {
    messages: Anthropic.MessageParam[];
  };

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    tools: [CREATE_BUSINESS_TOOL],
    messages,
  });

  // Check if Claude decided to call the create_business tool
  const toolUse = response.content.find((block) => block.type === "tool_use");

  if (toolUse && toolUse.type === "tool_use" && toolUse.name === "create_business") {
    return NextResponse.json({
      type: "complete",
      businessData: toolUse.input,
    });
  }

  // Otherwise return the text reply
  const textBlock = response.content.find((block) => block.type === "text");
  const text = textBlock && textBlock.type === "text" ? textBlock.text : "";

  return NextResponse.json({ type: "message", text });
}
