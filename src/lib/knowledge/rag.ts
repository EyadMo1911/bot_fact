
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { embedText } from "./embeddings";

const CHAT_MODEL = "gemini-3.6-flash";
const OPENAI_MODEL = "gpt-4o";
const MATCH_COUNT = 4;
const SIMILARITY_THRESHOLD = 0.1;
const MAX_CONTEXT_CHUNKS = 4;

export type RagSource = {
  chunk_id: string;
  knowledge_file_id: string;
  content: string;
  similarity: number;
  file_name: string | null;
};

export type RagResult = {
  answer: string;
  sources: RagSource[];
  usedContext: boolean;
};

type ChunkRow = {
  chunk_id: string;
  knowledge_file_id: string;
  content: string;
  metadata: { file_name?: string } | null;
  similarity: number;
};

type Provider = "openai" | "gemini";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  return new GoogleGenAI({ apiKey });
}

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured");
  return new OpenAI({ apiKey });
}

async function generateAnswer(
  provider: Provider,
  systemPrompt: string,
  contextBlocks: string,
  question: string
): Promise<string> {
  const groundingInstruction = [
    "أنت مساعد ذكي يعتمد حصريًا على المعلومات الواردة في السياق أدناه.",
    "قواعد صارمة:",
    "1) استخدم فقط المعلومات الموجودة في السياق للإجابة.",
    "2) إذا لم تجد إجابة واضحة، قل ذلك بصراحة واعتذر بلطف.",
    "3) لا تختلق معلومات.",
    "4) لا تذكر أرقام مصادر أو مراجع.",
    "5) أجب بنفس لغة سؤال المستخدم.",
    "6) كن مختصرًا وواضحًا ومباشرًا.",
  ].join("\n");

  const userContent = [
    `تعليمات البوت:\n${systemPrompt || "أنت مساعد مفيد."}`,
    groundingInstruction,
    `السياق:\n${contextBlocks}`,
    `سؤال المستخدم:\n${question}`,
  ].join("\n\n");

  let answer: string | undefined;

  if (provider === "openai") {
    const response = await getOpenAIClient().chat.completions.create({
      model: OPENAI_MODEL,
      messages: [{ role: "user", content: userContent }],
      temperature: 0.4,
      max_tokens: 800,
    });

    answer = response.choices[0]?.message?.content?.trim();
  } else {
    const response = await getGeminiClient().models.generateContent({
      model: CHAT_MODEL,
      contents: [{ role: "user", parts: [{ text: userContent }] }],
      config: {
        temperature: 0.4,
        maxOutputTokens: 800,
      },
    });

    answer = response.text?.trim();
  }

  if (!answer) throw new Error("Model returned an empty response");

  return answer
    .replace(/\[\d+\]/g, "")
    .replace(/\(\s*\d+\s*\)/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([.,!?،؛:])/g, "$1")
    .trim();
}

export async function answerWithRag(params: {
  supabase: any;
  botId: string;
  systemPrompt: string;
  question: string;
  isPublic?: boolean;
  provider?: Provider;
}): Promise<RagResult> {
  const {
    supabase,
    botId,
    systemPrompt,
    question,
    isPublic = false,
    provider = "gemini",
  } = params;

  const questionEmbedding = await embedText(question, "query");

  const functionName = isPublic
    ? "match_knowledge_chunks_public"
    : "match_knowledge_chunks";

  const { data: matches, error: matchError } = await supabase.rpc(
    functionName,
    {
      p_bot_id: botId,
      p_query_embedding: questionEmbedding,
      p_match_count: MATCH_COUNT,
    }
  );

  if (matchError) {
    console.error("RAG search error:", matchError);
    throw new Error(`Knowledge search failed: ${matchError.message}`);
  }

  const allRows = (matches ?? []) as ChunkRow[];

  console.log("RAG DEBUG:", {
    functionName,
    botId,
    question,
    embeddingDimensions: questionEmbedding.length,
    matchesCount: allRows.length,
    similarities: allRows.map((row) => row.similarity),
    firstMatch: allRows[0],
  });

  const topRows = allRows
    .filter(
      (row) =>
        typeof row.similarity === "number" &&
        Number.isFinite(row.similarity) &&
        row.similarity >= SIMILARITY_THRESHOLD &&
        typeof row.content === "string" &&
        row.content.trim().length > 0
    )
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, MAX_CONTEXT_CHUNKS);

  if (topRows.length === 0) {
    return {
      answer:
        "عذرًا، لم أجد معلومات ذات صلة في قاعدة المعرفة الخاصة بهذا البوت للإجابة على سؤالك. جرّب إعادة صياغة السؤال أو تواصل مع الإدارة لإضافة المعلومات المطلوبة.",
      sources: [],
      usedContext: false,
    };
  }

  const contextBlocks = topRows
    .map((row) => {
      const fileName = row.metadata?.file_name || "مستند";
      return `(${fileName})\n${row.content.slice(0, 1200)}`;
    })
    .join("\n\n---\n\n");

  const answer = await generateAnswer(
    provider,
    systemPrompt,
    contextBlocks,
    question
  );

  const sources: RagSource[] = topRows.map((row) => ({
    chunk_id: row.chunk_id,
    knowledge_file_id: row.knowledge_file_id,
    content: row.content,
    similarity: row.similarity,
    file_name: row.metadata?.file_name ?? null,
  }));

  return { answer, sources, usedContext: true };
}

export { CHAT_MODEL, OPENAI_MODEL, MATCH_COUNT, SIMILARITY_THRESHOLD };
