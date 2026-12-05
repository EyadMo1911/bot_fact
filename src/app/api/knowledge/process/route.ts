import { NextRequest, NextResponse } from "next/server";
import {
  createClient,
  createAdminClient,
} from "../../../../lib/supabase/server";
import {
  extractText,
  splitIntoChunks,
} from "../../../../lib/knowledge/extract-text";
import {
  embedTexts,
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS,
} from "../../../../lib/knowledge/embeddings";

export const runtime = "nodejs";
export const maxDuration = 300;

const BUCKET_NAME = "knowledge-files";
const INSERT_BATCH_SIZE = 50;
const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const supabaseAdmin = createAdminClient();

  let processingFileId: string | null = null;
  let processingUserId: string | null = null;

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    processingUserId = user.id;

    const body = await request.json();
    const { botId, knowledgeFileId } = body;

    if (typeof botId !== "string" || typeof knowledgeFileId !== "string") {
      return NextResponse.json(
        { error: "botId and knowledgeFileId are required" },
        { status: 400 }
      );
    }

    processingFileId = knowledgeFileId;

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const isAdmin = profile?.role === "ADMIN";

    const botQuery = supabase.from("bots").select("id, name, owner_id").eq("id", botId);

    const { data: bot, error: botError } = isAdmin
      ? await botQuery.single()
      : await botQuery.eq("owner_id", user.id).single();

    if (botError || !bot) {
      return NextResponse.json(
        { error: "Bot not found or access denied" },
        { status: 404 }
      );
    }

    const fileQuery = supabase
      .from("knowledge_files")
      .select("id, file_name, storage_path, mime_type, size_bytes, status, owner_id")
      .eq("id", knowledgeFileId);

    const { data: file, error: fileError } = isAdmin
      ? await fileQuery.single()
      : await fileQuery.eq("owner_id", user.id).single();

    if (fileError || !file) {
      return NextResponse.json(
        { error: "Knowledge file not found or access denied" },
        { status: 404 }
      );
    }

    const { data: relation, error: relationError } = await supabase
      .from("bot_knowledge")
      .select("bot_id")
      .eq("bot_id", botId)
      .eq("knowledge_file_id", knowledgeFileId)
      .maybeSingle();

    if (relationError || !relation) {
      return NextResponse.json(
        { error: "This file is not linked to this bot" },
        { status: 403 }
      );
    }

    const { error: statusError } = await supabaseAdmin
      .from("knowledge_files")
      .update({ status: "processing", error_message: null })
      .eq("id", knowledgeFileId);

    if (statusError) {
      throw new Error(`Failed to update file status: ${statusError.message}`);
    }

    const { data: storageFile, error: downloadError } = await supabase.storage
      .from(BUCKET_NAME)
      .download(file.storage_path);

    if (downloadError || !storageFile) {
      throw new Error(downloadError?.message || "Failed to download file");
    }

    if (storageFile.size > MAX_FILE_SIZE) {
      throw new Error("File exceeds the 20 MB limit");
    }

    const buffer = Buffer.from(await storageFile.arrayBuffer());

    const extractedText = await extractText(buffer, file.file_name, file.mime_type || "");

    const chunks = splitIntoChunks(extractedText);

    if (chunks.length === 0) {
      throw new Error("No readable text chunks found");
    }

    const embeddings = await embedTexts(chunks, "document", file.file_name);

    if (embeddings.length !== chunks.length) {
      throw new Error("Embeddings count does not match chunks count");
    }

    const chunksOwnerId = file.owner_id;

    const allRows = chunks.map((chunk, index) => ({
      bot_id: botId,
      knowledge_file_id: knowledgeFileId,
      owner_id: chunksOwnerId,
      chunk_index: index,
      content: chunk,
      embedding: embeddings[index],
      metadata: { file_name: file.file_name },
    }));

    const { error: deleteError } = await supabaseAdmin
      .from("knowledge_chunks")
      .delete()
      .eq("knowledge_file_id", knowledgeFileId)
      .eq("bot_id", botId);

    if (deleteError) {
      throw new Error(`Failed to clear old chunks: ${deleteError.message}`);
    }

    let savedChunks = 0;

    for (let start = 0; start < allRows.length; start += INSERT_BATCH_SIZE) {
      const batch = allRows.slice(start, start + INSERT_BATCH_SIZE);

      const { error: insertError } = await supabaseAdmin
        .from("knowledge_chunks")
        .insert(batch);

      if (insertError) {
        throw new Error(`Failed to save chunks: ${insertError.message}`);
      }

      savedChunks += batch.length;
    }

    const { error: updateError } = await supabaseAdmin
      .from("knowledge_files")
      .update({ status: "ready", error_message: null })
      .eq("id", knowledgeFileId);

    if (updateError) {
      throw new Error(
        `Chunks saved but file status update failed: ${updateError.message}`
      );
    }

    return NextResponse.json({
      success: true,
      message: "Knowledge file processed successfully",
      botId,
      knowledgeFileId,
      fileName: file.file_name,
      extractedCharacters: extractedText.length,
      chunksCount: savedChunks,
      embeddingModel: EMBEDDING_MODEL,
      embeddingDimensions: EMBEDDING_DIMENSIONS,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown processing error";

    console.error("Knowledge processing error:", message);

    if (processingFileId && processingUserId) {
      await supabaseAdmin
        .from("knowledge_files")
        .update({
          status: "failed",
          error_message: message.slice(0, 1000),
        })
        .eq("id", processingFileId);
    }

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}