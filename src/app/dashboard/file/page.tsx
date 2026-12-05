"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, FileText, Loader2 } from "lucide-react";


function FileViewerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileId = searchParams.get("id");

  const [content, setContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!fileId) {
      setError("لم يتم تحديد الملف");
      setLoading(false);
      return;
    }

    let mounted = true;

    async function loadFile() {
      try {
        const res = await fetch("/api/knowledge/file-content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId }),
        });

        if (!res.ok) {
          throw new Error("تعذر تحميل الملف");
        }

        const text = await res.text();
        const disposition = res.headers.get("content-disposition");
        
        let name = "الملف";
        if (disposition && disposition.includes("filename=")) {
          const match = disposition.match(/filename="([^"]+)"/);
          if (match && match[1]) {
            name = decodeURIComponent(match[1]);
          }
        }

        if (mounted) {
          setContent(text);
          setFileName(name);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "حدث خطأ");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadFile();

    return () => {
      mounted = false;
    };
  }, [fileId]);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F7FAF7]">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <FileText size={22} />
            </div>
            <h1 className="truncate font-extrabold text-gray-800">
              {fileName || "جاري التحميل..."}
            </h1>
          </div>

          <button
            onClick={() => router.push("/dashboard?section=knowledge")}
            className="flex items-center gap-2 rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-200"
          >
            <ArrowRight size={16} />
            العودة للمعرفة
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-4 sm:p-8">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-gray-100 bg-white py-32">
            <div className="flex flex-col items-center gap-3 text-gray-500">
              <Loader2 className="animate-spin text-[#006C35]" size={32} />
              <p className="text-sm font-bold">جاري تحميل محتوى الملف...</p>
            </div>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
            <p className="font-bold">{error}</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-10">
            <pre className="whitespace-pre-wrap break-words font-sans text-base leading-8 text-gray-800">
              {content}
            </pre>
          </div>
        )}
      </main>
    </div>
  );
}

export default function FileViewerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F7FAF7]">
          <Loader2 className="animate-spin text-[#006C35]" size={28} />
        </div>
      }
    >
      <FileViewerContent />
    </Suspense>
  );
}