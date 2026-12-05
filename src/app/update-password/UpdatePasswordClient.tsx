
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";

export default function UpdatePasswordClient() {
  const router = useRouter();
  const supabase = createClient();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setError("يجب أن تحتوي كلمة المرور على حرف إنجليزي كبير.");
      return;
    }

    if (!/[a-z]/.test(password)) {
      setError("يجب أن تحتوي كلمة المرور على حرف إنجليزي صغير.");
      return;
    }

    if (!/[0-9]/.test(password)) {
      setError("يجب أن تحتوي كلمة المرور على رقم واحد على الأقل.");
      return;
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      setError("يجب أن تحتوي كلمة المرور على رمز خاص.");
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error(
          "رابط إعادة تعيين كلمة المرور غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا."
        );
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        throw updateError;
      }

      setSuccess(true);

      await supabase.auth.signOut();

      setTimeout(() => {
        router.replace("/login");
      }, 2500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء تحديث كلمة المرور."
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
            تعيين كلمة مرور جديدة
          </h1>

          <p className="text-sm leading-7 text-gray-500">
            أدخل كلمة المرور الجديدة لحسابك، ثم أكدها للمتابعة.
          </p>
        </div>

        {success ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-green-600" />
            <p className="font-bold text-green-800">
              تم تحديث كلمة المرور بنجاح.
            </p>
            <p className="mt-2 text-sm text-green-700">
              جاري تحويلك إلى صفحة تسجيل الدخول...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-bold text-[#183D29]">
                كلمة المرور الجديدة
              </label>

              <div className="relative">
                <Lock className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور الجديدة"
                  autoComplete="new-password"
                  required
                  disabled={loading}
                  className="w-full rounded-2xl border border-[#E2EAE3] py-4 pl-12 pr-12 text-sm outline-none transition focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#087443]"
                  aria-label="إظهار أو إخفاء كلمة المرور"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#183D29]">
                تأكيد كلمة المرور
              </label>

              <div className="relative">
                <Lock className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور"
                  autoComplete="new-password"
                  required
                  disabled={loading}
                  className="w-full rounded-2xl border border-[#E2EAE3] py-4 pl-12 pr-12 text-sm outline-none transition focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#087443]"
                  aria-label="إظهار أو إخفاء تأكيد كلمة المرور"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#F2F8F3] p-4 text-xs leading-7 text-[#397451]">
              يجب أن تحتوي كلمة المرور على:
              <ul className="mt-1 list-inside list-disc">
                <li>8 أحرف على الأقل.</li>
                <li>حرف إنجليزي كبير وحرف صغير.</li>
                <li>رقم واحد على الأقل.</li>
                <li>رمز خاص مثل @ أو # أو !</li>
              </ul>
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
              {loading ? "جاري تحديث كلمة المرور..." : "حفظ كلمة المرور الجديدة"}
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
