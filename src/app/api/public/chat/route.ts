import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";
import { answerWithRag } from "../../../../lib/knowledge/rag";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { botId, message, conversationId } = body;

    if (typeof botId !== "string" || !botId.trim()) {
      return NextResponse.json({ error: "botId is required" }, { status: 400 });
    }

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "message is required" },
        { status: 400 }
      );
    }

    const trimmedMessage = message.trim().slice(0, 4000);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile lookup error:", profileError.message);
    }

    const isAdmin = profile?.role === "ADMIN";

    const botQuery = supabase
      .from("bots")
      .select("id, owner_id, name, system_prompt, status")
      .eq("id", botId);

    const { data: bot, error: botError } = isAdmin
      ? await botQuery.single()
      : await botQuery.eq("owner_id", user.id).single();

    if (botError || !bot) {
      console.error("Bot lookup error:", botError?.message);
      return NextResponse.json(
        { error: "Bot not found or access denied" },
        { status: 404 }
      );
    }

    if (bot.status !== "active") {
      return NextResponse.json(
        { error: "هذا البوت غير نشط. فعّله أولًا قبل التجربة." },
        { status: 400 }
      );
    }

    let activeConversationId: string | null =
      typeof conversationId === "string" && conversationId.trim()
        ? conversationId.trim()
        : null;

    if (activeConversationId) {
      const { data: existing, error: existingError } = await supabase
        .from("conversations")
        .select("id, bot_id, owner_id")
        .eq("id", activeConversationId)
        .single();

      if (
        existingError ||
        !existing ||
        existing.owner_id !== user.id ||
        existing.bot_id !== botId
      ) {
        return NextResponse.json(
          { error: "Conversation not found or access denied" },
          { status: 404 }
        );
      }
    } else {
      const title = trimmedMessage.slice(0, 60);
      const { data: created, error: createError } = await supabase
        .from("conversations")
        .insert({
          bot_id: botId,
          owner_id: user.id,
          title,
        })
        .select("id")
        .single();

      if (createError || !created) {
        console.error("Conversation create error:", createError?.message);
        return NextResponse.json(
          { error: "Failed to create conversation" },
          { status: 500 }
        );
      }

      activeConversationId = created.id;
    }

    const { error: userMessageError } = await supabase
      .from("messages")
      .insert({
        conversation_id: activeConversationId,
        role: "user",
        content: trimmedMessage,
      });

    if (userMessageError) {
      return NextResponse.json(
        { error: "Failed to save user message" },
        { status: 500 }
      );
    }

    let rag;
    try {
      rag = await answerWithRag({
        supabase,
        botId,
        systemPrompt: bot.system_prompt ?? "",
        question: trimmedMessage,
        isPublic: false,
      });
    } catch (ragError) {
      const msg =
        ragError instanceof Error ? ragError.message : "RAG error";
      console.error("RAG error:", msg);
      return NextResponse.json(
        { error: `تعذر الحصول على إجابة: ${msg}` },
        { status: 500 }
      );
    }

    const { error: assistantMessageError } = await supabase
      .from("messages")
      .insert({
        conversation_id: activeConversationId,
        role: "assistant",
        content: rag.answer,
        sources: rag.sources,
      });

    if (assistantMessageError) {
      return NextResponse.json(
        { error: "Failed to save assistant message" },
        { status: 500 }
      );
    }

    await supabase
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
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
      error instanceof Error ? error.message : "Unknown chat error";
    console.error("Chat error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}