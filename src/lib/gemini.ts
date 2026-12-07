import { GoogleGenAI } from "@google/genai";

const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
] as const;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

export async function generateGeminiText(params: {
  systemInstruction: string;
  prompt: string;
  fallbackText: string;
}): Promise<{ text: string; modelUsed: string }> {
  const { systemInstruction, prompt, fallbackText } = params;
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return { text: fallbackText, modelUsed: "deterministic-fallback" };
  }

  const ai = new GoogleGenAI({ apiKey });

  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.35,
        },
      });

      const text = response.text?.trim();
      if (text) {
        return { text, modelUsed: model };
      }
    } catch (error) {
      console.warn(`[Gemini API fallback - ${model}]`, error);
    }
  }

  return { text: fallbackText, modelUsed: "deterministic-fallback" };
}
