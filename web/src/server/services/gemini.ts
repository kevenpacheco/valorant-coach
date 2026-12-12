import { GoogleGenAI } from '@google/genai';

/** Ids of the Gemini models the key can use (without the "models/" prefix). */
export async function listGeminiModels(apiKey: string): Promise<string[]> {
  const ai = new GoogleGenAI({ apiKey });
  const ids: string[] = [];
  for await (const model of await ai.models.list()) {
    const id = model.name?.replace(/^models\//, '');
    if (id && /gemini/i.test(id)) ids.push(id);
  }
  return ids.sort();
}
