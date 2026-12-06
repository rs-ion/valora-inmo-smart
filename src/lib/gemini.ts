import { GoogleGenAI } from "@google/genai";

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

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.35,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return { text: fallbackText, modelUsed: "deterministic-fallback" };
    }
    return { text, modelUsed: "gemini-2.5-flash" };
  } catch (error) {
    console.warn("[Gemini API fallback]", error);
    return { text: fallbackText, modelUsed: "deterministic-fallback" };
  }
}
