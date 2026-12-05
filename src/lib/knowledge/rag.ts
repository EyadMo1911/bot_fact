import { GoogleGenAI } from "@google/genai";
import { embedText } from "./embeddings";

const CHAT_MODEL = "gemini-3.6-flash";
const MATCH_COUNT = 4;
const SIMILARITY_THRESHOLD = 0.5;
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

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  return new GoogleGenAI({ apiKey });
}

export async function answerWithRag(params: {
  supabase: any;
  botId: string;
  systemPrompt: string;
  question: string;
  isPublic?: boolean;
}): Promise<RagResult> {
  const {
    supabase,
    botId,
    systemPrompt,
    question,
    isPublic = false,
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
    throw new Error(`Knowledge search failed: ${matchError.message}`);
  }

  const rows = ((matches ?? []) as ChunkRow[]).filter(
    (row) =>
      typeof row.similarity === "number" &&
      row.similarity >= SIMILARITY_THRESHOLD
  );

  const topRows = rows.slice(0, MAX_CONTEXT_CHUNKS);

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
      const trimmed = row.content.slice(0, 1200);
      return `(${fileName})\n${trimmed}`;
    })
    .join("\n\n---\n\n");

  const groundingInstruction = [
    "أنت مساعد ذكي يعتمد حصريًا على المعلومات الواردة في السياق أدناه.",
    "قواعد صارمة:",
    "1) استخدم فقط المعلومات الموجودة في السياق للإجابة.",
    "2) إذا لم يكن السؤال متعلقًا بمحتوى السياق أو لم تجد إجابة واضحة، قل ذلك بصراحة واعتذر بلطف.",
    "3) لا تختلق معلومات أو مصادر غير موجودة.",
    "4) لا تذكر أي أرقام مصادر أو مراجع أو أقواس مربعة مثل [1] أو [2] في إجابتك نهائيًا.",
    "5) اكتب الإجابة كنص عادي متصل بدون أي إشارات أو هوامش أو مصادر.",
    "6) أجب بنفس لغة سؤال المستخدم.",
    "7) كن مختصرًا وواضحًا ومباشرًا في ردودك.",
  ].join("\n");

  const userContent = [
    `تعليمات البوت:\n${systemPrompt || "أنت مساعد مفيد."}`,
    groundingInstruction,
    `السياق:\n${contextBlocks}`,
    `سؤال المستخدم:\n${question}`,
  ].join("\n\n");

  const ai = getClient();

  const response = await ai.models.generateContent({
    model: CHAT_MODEL,
    contents: [{ role: "user", parts: [{ text: userContent }] }],
    config: {
      temperature: 0.4,
      maxOutputTokens: 800,
    },
  });

  let answer = response.text?.trim();

  if (!answer) {
    throw new Error("Gemini returned an empty response");
  }

  answer = answer
    .replace(/\[\d+\]/g, "")
    .replace(/\(\s*\d+\s*\)/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([.,!?،؛:])/g, "$1")
    .trim();

  const sources: RagSource[] = topRows.map((row) => ({
    chunk_id: row.chunk_id,
    knowledge_file_id: row.knowledge_file_id,
    content: row.content,
    similarity: row.similarity,
    file_name: row.metadata?.file_name ?? null,
  }));

  return { answer, sources, usedContext: true };
}

export { CHAT_MODEL, MATCH_COUNT, SIMILARITY_THRESHOLD };