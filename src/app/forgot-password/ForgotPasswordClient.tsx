
"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Mail,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";

export default function ForgotPasswordClient() {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/confirm`,
        }
      );

      if (error) {
        throw error;
      }

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء إرسال رابط استعادة كلمة المرور."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[#F7FAF7] px-4 py-10"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E2EAE3] bg-white p-7 shadow-xl shadow-[#183D29]/5 sm:p-9">
        <div className="mb-7 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#087443]/10">
            <ShieldCheck className="h-8 w-8 text-[#087443]" />
          </div>
        </div>

        <div className="mb-8 text-center">
          <h1 className="mb-3 text-2xl font-extrabold text-[#183D29]">
            استعادة كلمة المرور
          </h1>

          <p className="text-sm leading-7 text-gray-500">
            أدخل بريدك الإلكتروني وسنرسل لك رابطًا لإعادة تعيين كلمة المرور.
          </p>
        </div>

        {success ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-green-600" />

            <p className="font-bold text-green-800">
              تم إرسال طلب استعادة كلمة المرور
            </p>

            <p className="mt-2 text-sm leading-7 text-green-700">
              إذا كان البريد الإلكتروني مسجلًا لدينا، ستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور. يرجى مراجعة صندوق الوارد والرسائل غير المرغوب فيها.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-[#183D29]">
                البريد الإلكتروني
              </label>

              <div className="relative">
                <Mail className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  autoComplete="email"
                  required
                  disabled={loading}
                  className="w-full rounded-2xl border border-[#E2EAE3] py-4 pl-4 pr-12 text-sm outline-none transition focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#087443] py-4 font-bold text-white transition hover:bg-[#065D36] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "جاري إرسال الرابط..." : "إرسال رابط الاستعادة"}
              {!loading && <ArrowLeft size={18} />}
            </button>
          </form>
        )}

        <div className="mt-7 border-t border-[#EAEFEA] pt-6 text-center">
          <Link
            href="/login"
            className="text-sm font-bold text-[#087443] hover:text-[#065D36]"
          >
            العودة إلى تسجيل الدخول
          </Link>
        </div>
      </div>
    </main>
  );
}
