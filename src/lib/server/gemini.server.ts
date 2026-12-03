import { generateText } from "ai";

import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { getAiSettings, getSecret } from "./db.server";

export type ChatTurn = { role: "user" | "assistant"; text: string };

type GenerateArgs = {
  system: string;
  turns: ChatTurn[];
  /** When set, Gemini is asked for JSON matching this (OpenAPI-subset) schema. */
  responseSchema?: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
};

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

/**
 * Generates text with the Google Gemini API (free tier key from Google AI Studio),
 * configured by the super admin. Falls back to the Lovable AI gateway when no
 * Gemini key is set and LOVABLE_API_KEY exists.
 */
export async function generate(args: GenerateArgs): Promise<string> {
  const settings = await getAiSettings();
  const geminiKey = await getSecret("GEMINI_API_KEY");

  if (geminiKey && settings.provider === "gemini") {
    return callGemini(geminiKey, settings.model || "gemini-flash-latest", args);
  }

  const lovableKey = process.env.LOVABLE_API_KEY;
  if (lovableKey) {
    const gateway = createLovableAiGatewayProvider(lovableKey);
    const transcript = args.turns
      .map((t) => `${t.role === "user" ? "Traveller" : "Assistant"}: ${t.text}`)
      .join("\n");
    const { text } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      system:
        args.system + (args.responseSchema ? "\nRespond with ONLY valid JSON, no markdown." : ""),
      prompt: transcript,
    });
    return text;
  }

  throw new Error("AI_NOT_CONFIGURED: Add a Gemini API key in Admin → API keys.");
}

async function callGemini(key: string, model: string, args: GenerateArgs): Promise<string> {
  const body = {
    systemInstruction: { parts: [{ text: args.system }] },
    contents: args.turns.map((t) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [{ text: t.text }],
    })),
    generationConfig: {
      temperature: args.temperature ?? 0.7,
      maxOutputTokens: args.maxOutputTokens ?? 2048,
      ...(args.responseSchema
        ? { responseMimeType: "application/json", responseSchema: args.responseSchema }
        : {}),
    },
  };

  const res = await fetch(`${GEMINI_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (res.status === 429)
      throw new Error("429: The AI is busy (free-tier limit). Please retry in a minute.");
    throw new Error(`Gemini error ${res.status}: ${detail.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text)
    throw new Error(
      "Gemini returned an empty answer (it may have been blocked by safety filters).",
    );
  return text;
}

/** Lists text models available to a key — used by the admin "Test" button. */
export async function listGeminiModels(key: string): Promise<string[]> {
  const res = await fetch(`${GEMINI_BASE}/models?pageSize=200`, {
    headers: { "x-goog-api-key": key },
  });
  if (!res.ok) throw new Error(`Gemini rejected the key (${res.status}).`);
  const json = (await res.json()) as {
    models?: { name: string; supportedGenerationMethods?: string[] }[];
  };
  return (json.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((n) => n.includes("gemini"));
}

export function parseJsonLoose(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  return JSON.parse(start >= 0 && end >= 0 ? cleaned.slice(start, end + 1) : cleaned);
}
