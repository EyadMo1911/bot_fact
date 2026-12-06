import { NextRequest, NextResponse } from "next/server";
import {
  createClient,
  createAdminClient,
} from "@/lib/supabase/server";
import { answerWithRag } from "@/lib/knowledge/rag";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);
    }

    const body = await request.json();
    const { botId, message, conversationId } = body;

    if (typeof botId !== "string" || !botId.trim()) {
      return NextResponse.json(
        { error: "botId is required" },
        { status: 400 }
      );
    }

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "message is required" },
        { status: 400 }
      );
    }

    const trimmedMessage = message.trim().slice(0, 4000);

    const supabaseAdmin = createAdminClient();
    const clientToUse = user ? supabase : supabaseAdmin;

    // Get bot
    const { data: bot, error: botError } = await clientToUse
      .from("bots")
      .select(
        "id, owner_id, name, system_prompt, status, ai_provider, ai_model"
      )
      .eq("id", botId)
      .single();

    if (botError || !bot) {
      console.error("Bot lookup error:", botError);

      return NextResponse.json(
        { error: "Bot not found or access denied" },
        { status: 404 }
      );
    }

    if (bot.status !== "active") {
      return NextResponse.json(
        {
          error: "هذا البوت غير نشط. فعّله أولًا قبل التجربة.",
        },
        { status: 400 }
      );
    }

    const provider =
      bot.ai_provider === "openai" ? "openai" : "gemini";

    let activeConversationId: string | null =
      typeof conversationId === "string" && conversationId.trim()
        ? conversationId.trim()
        : null;

    const ownerId = user ? user.id : bot.owner_id;

    // Get or create conversation
    if (activeConversationId) {
      const { data: existing, error: existingError } =
        await clientToUse
          .from("conversations")
          .select("id, bot_id, owner_id")
          .eq("id", activeConversationId)
          .single();

      if (
        existingError ||
        !existing ||
        existing.bot_id !== botId ||
        existing.owner_id !== ownerId
      ) {
        return NextResponse.json(
          {
            error: "Conversation not found or access denied",
          },
          { status: 404 }
        );
      }
    } else {
      const title = trimmedMessage.slice(0, 60);

      const { data: created, error: createError } =
        await clientToUse
          .from("conversations")
          .insert({
            bot_id: botId,
            owner_id: ownerId,
            title,
          })
          .select("id")
          .single();

      if (createError || !created) {
        console.error("Create conversation error:", createError);

        return NextResponse.json(
          { error: "Failed to create conversation" },
          { status: 500 }
        );
      }

      activeConversationId = created.id;
    }

    // Save user message
    const { error: userMessageError } = await clientToUse
      .from("messages")
      .insert({
        conversation_id: activeConversationId,
        role: "user",
        content: trimmedMessage,
      });

    if (userMessageError) {
      console.error("Save user message error:", userMessageError);

      return NextResponse.json(
        { error: "Failed to save user message" },
        { status: 500 }
      );
    }

    // Always use service role for knowledge retrieval
    const ragSupabase = supabaseAdmin;

    console.log("PUBLIC CHAT DEBUG:", {
      userId: user?.id ?? null,
      botId: bot.id,
      ownerId: bot.owner_id,
      provider,
      ragClient: "service_role",
    });

    // Generate RAG answer
    let rag;

    try {
      rag = await answerWithRag({
        supabase: ragSupabase,
        botId: bot.id,
        systemPrompt: bot.system_prompt ?? "",
        question: trimmedMessage,
        isPublic: false,
        provider,
      });
    } catch (ragError) {
      const msg =
        ragError instanceof Error
          ? ragError.message
          : "RAG error";

      console.error("RAG error:", msg);

      return NextResponse.json(
        { error: `تعذر الحصول على إجابة: ${msg}` },
        { status: 500 }
      );
    }

    // Save assistant response
    const { error: assistantMessageError } = await clientToUse
      .from("messages")
      .insert({
        conversation_id: activeConversationId,
        role: "assistant",
        content: rag.answer,
        sources: rag.sources,
      });

    if (assistantMessageError) {
      console.error(
        "Save assistant message error:",
        assistantMessageError
      );

      return NextResponse.json(
        { error: "Failed to save assistant response" },
        { status: 500 }
      );
    }

    // Update conversation timestamp
    await clientToUse
      .from("conversations")
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq("id", activeConversationId);

    return NextResponse.json({
      success: true,
      conversationId: activeConversationId,
      answer: rag.answer,
      sources: rag.sources,
      usedContext: rag.usedContext,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown chat error";

    console.error("Public chat error:", message);

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
