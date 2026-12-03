import { GoogleGenAI } from "@google/genai";

/**
 * Gemini client — Google AI Studio API key.
 * The key is a public-by-design client key (VITE_ prefix, baked into
 * the bundle at build time). Never put a secret key here.
 */
let client: GoogleGenAI | null = null;

export function hasGeminiKey(): boolean {
  return Boolean(import.meta.env.VITE_GEMINI_API_KEY as string | undefined);
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error(
      "VITE_GEMINI_API_KEY is not set — copy .env.example to .env and add a Google AI Studio key.",
    );
  }
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export async function generateText(prompt: string, model = "gemini-3.5-flash-lite"): Promise<string> {
  const ai = getGeminiClient();
  const res = await ai.models.generateContent({ model, contents: prompt });
  return res.text ?? "";
}
