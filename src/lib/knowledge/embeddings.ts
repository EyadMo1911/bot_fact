
import { GoogleGenAI } from "@google/genai";

const EMBEDDING_MODEL = "gemini-embedding-2";
const EMBEDDING_DIMENSIONS = 768;
const EMBEDDING_BATCH_SIZE = 16;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  return new GoogleGenAI({ apiKey });
}

export type EmbeddingKind = "document" | "query";

function buildEmbeddingText(
  text: string,
  kind: EmbeddingKind,
  title?: string
): string {
  if (kind === "document") {
    const safeTitle = title?.trim() || "Knowledge Document";

    return `task: question answering | title: ${safeTitle} | text: ${text}`;
  }

  return `task: question answering | query: ${text}`;
}

export async function embedTexts(
  texts: string[],
  kind: EmbeddingKind,
  title?: string
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const ai = getClient();
  const embeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);

    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: batch.map((text) => ({
        parts: [{ text: buildEmbeddingText(text, kind, title) }],
      })),
      config: {
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });

    const batchEmbeddings = response.embeddings;

    if (!batchEmbeddings || batchEmbeddings.length !== batch.length) {
      throw new Error("Gemini returned an invalid embeddings response");
    }

    for (const item of batchEmbeddings) {
      const values = item.values;

      if (!values || values.length !== EMBEDDING_DIMENSIONS) {
        throw new Error("Invalid embedding dimensions returned by Gemini");
      }

      embeddings.push(values);
    }
  }

  return embeddings;
}

export async function embedText(
  text: string,
  kind: EmbeddingKind,
  title?: string
): Promise<number[]> {
  const [embedding] = await embedTexts([text], kind, title);

  if (!embedding) {
    throw new Error("Failed to generate embedding");
  }

  return embedding;
}

export { EMBEDDING_MODEL, EMBEDDING_DIMENSIONS };
