
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Bot,
  Loader2,
  Send,
  ShieldCheck,
  ArrowLeft,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export default function EmbedPage({
  params,
}: {
  params: { botId: string };
}) {
  const { botId } = params;
  const supabase = createClient();

  const [bot, setBot] = useState<{ id: string; name: string } | null>(null);
  const [loadingBot, setLoadingBot] = useState(true);
  const [botError, setBotError] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;

    async function loadBot() {
      const { data, error } = await supabase
        .from("bots")
        .select("id, name, status")
        .eq("id", botId)
        .eq("status", "active")
        .single();

      if (!mounted) return;

      if (error || !data) {
        setBotError("هذا البوت غير متاح أو غير نشط.");
      } else {
        setBot(data);
      }

      setLoadingBot(false);
    }

    loadBot();

    return () => {
      mounted = false;
    };
  }, [botId, supabase]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function sendMessage() {
    const text = input.trim();

    if (!text || sending) return;

    setChatError("");

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/public/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botId, message: text }),
      });

      const payload = await response.json();

      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || "فشل إرسال الرسالة");
      }

      const assistantMessage: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: payload.answer,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "حدث خطأ غير متوقع";

      setChatError(msg);
    } finally {
      setSending(false);
    }
  }

  const suggestions = [
    "ما الخدمات التي تقدمونها؟",
    "كيف يمكنني التواصل معكم؟",
    "أريد معرفة المزيد من المعلومات",
  ];

  if (loadingBot) {
    return (
      <main
        dir="rtl"
        className="flex h-[100dvh] items-center justify-center bg-[#F7F9F7]"
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-[#006C35]" size={28} />
          <p className="text-sm text-gray-500">جاري تجهيز المحادثة...</p>
        </div>
      </main>
    );
  }

  if (botError || !bot) {
    return (
      <main
        dir="rtl"
        className="flex h-[100dvh] items-center justify-center bg-[#F7F9F7] p-5"
      >
        <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <Bot size={32} className="mx-auto mb-4 text-red-500" />
          <h2 className="font-bold text-gray-900">البوت غير متاح</h2>
          <p className="mt-2 text-sm text-gray-500">
            {botError || "تعذر الوصول إلى هذا البوت حالياً"}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="flex h-[100dvh] flex-col overflow-hidden bg-[#F7F9F7] text-[#172B20]"
    >
      {/* Header */}
      <header className="z-10 shrink-0 border-b border-white/10 bg-[#075332] text-white">
        <div className="flex h-[76px] w-full items-center justify-between px-6 sm:px-10 lg:px-14">

          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
              <Bot size={23} />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold sm:text-lg">
                {bot.name}
              </h1>

              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/70">
                <span className="h-1.5 w-1.5 rounded-full bg-[#82D9A6]" />
                <span>متاح الآن</span>
                <span className="text-white/30">|</span>
                <span>مساعد ذكي</span>
              </div>
            </div>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white p-1.5 shadow-sm">
            <Image
              src="/images/saudi-emblem.png"
              alt="شعار المملكة العربية السعودية"
              width={48}
              height={48}
              priority
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>

        </div>
      </header>

      {/* Chat Area */}
      <section
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 py-7 sm:px-8 sm:py-10">

          {/* Welcome Screen */}
          {messages.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center py-8">

              <div className="mb-5 flex items-center gap-2 rounded-full border border-[#006C35]/10 bg-white px-4 py-2">
                <Sparkles size={14} className="text-[#B18A26]" />
                <span className="text-xs font-semibold text-[#006C35]">
                  المساعد الذكي
                </span>
              </div>

              <h2 className="max-w-2xl text-center text-2xl font-extrabold leading-relaxed tracking-tight text-[#123B27] sm:text-3xl">
                مرحباً بك في {bot.name}
              </h2>

              <p className="mt-3 max-w-md text-center text-sm leading-7 text-gray-500">
                يسعدنا مساعدتك
                <br />
                اكتب سؤالك وسنقدم لك المعلومات التي تحتاجها
              </p>

              {/* Suggestions */}
              <div className="mt-10 w-full max-w-xl">

                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500">
                    ابدأ بسؤال
                  </span>
                  <span className="text-[10px] text-gray-400">
                    اقتراحات لك
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setInput(suggestion)}
                      className="group flex min-h-[100px] flex-col items-start justify-between rounded-xl border border-gray-200 bg-white p-4 text-right transition-all duration-200 hover:-translate-y-0.5 hover:border-[#006C35]/30 hover:shadow-md hover:shadow-[#006C35]/5"
                    >
                      <span className="text-sm font-medium leading-6 text-gray-600 transition-colors group-hover:text-[#006C35]">
                        {suggestion}
                      </span>

                      <div className="mt-3 flex w-full items-center justify-between">
                        <span className="text-[10px] text-gray-300">
                          0{index + 1}
                        </span>
                        <ArrowLeft
                          size={15}
                          className="text-gray-300 transition-colors group-hover:text-[#006C35]"
                        />
                      </div>
                    </button>
                  ))}
                </div>

              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((message) => (
            <div
              key={message.id}
              className={`mb-6 flex items-start gap-3 ${
                message.role === "user"
                  ? "justify-start"
                  : "justify-end"
              }`}
            >
              {message.role === "assistant" && (
                <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#006C35]/10 bg-white text-[#006C35]">
                  <Bot size={19} />
                </div>
              )}

              <div
                className={`max-w-[88%] px-4 py-3.5 text-sm leading-7 sm:max-w-[75%] sm:px-5 ${
                  message.role === "user"
                    ? "rounded-2xl rounded-bl-md bg-[#087443] text-white"
                    : "rounded-2xl rounded-br-md border border-gray-200/70 bg-white text-gray-700 shadow-sm"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">
                  {message.content}
                </p>
              </div>

              {message.role === "user" && (
                <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C9A227]/10 text-xs font-bold text-[#947315]">
                  أنت
                </div>
              )}
            </div>
          ))}

          {/* Thinking */}
          {sending && (
            <div className="mb-5 flex items-center justify-end gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-500">
                <Loader2
                  size={16}
                  className="animate-spin text-[#006C35]"
                />
                جاري التفكير...
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#006C35]">
                <Bot size={19} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Error */}
      {chatError && (
        <div className="mx-auto mb-2 w-full max-w-4xl px-4 sm:px-8">
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            {chatError}
          </div>
        </div>
      )}

      {/* Input Area */}
      <footer className="z-10 shrink-0 border-t border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-8">
        <div className="mx-auto max-w-4xl">

          <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-[#FAFBFA] p-2 transition-all focus-within:border-[#006C35]/40 focus-within:bg-white focus-within:shadow-sm">

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="اكتب سؤالك هنا..."
              disabled={sending}
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 disabled:opacity-50"
            />

            <button
              onClick={sendMessage}
              disabled={sending || !input.trim()}
              aria-label="إرسال الرسالة"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#006C35] text-white transition-all hover:bg-[#00552A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? (
                <Loader2 size={19} className="animate-spin" />
              ) : (
                <Send size={19} />
              )}
            </button>

          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-gray-400">
            <ShieldCheck size={12} className="text-[#006C35]" />
            <span>محادثتك مدعومة بالذكاء الاصطناعي</span>
          </div>

        </div>
      </footer>
    </main>
  );
}
