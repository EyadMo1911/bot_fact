
"use client";

import { useState, type FormEvent } from "react";
import {
  Mail,
  Lock,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  Sparkles,
  Building2,
  Network,
  CheckCircle2,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isLoading) return;

    setIsLoading(true);
    setErrorMessage("");

    try {
      const user = await login(email.trim(), password);

      if (user.status === "PENDING") {
        router.push("/pending-approval");
      } else {
        router.push("/dashboard");
      }

      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main
      dir="rtl"
      className="relative flex min-h-screen overflow-hidden bg-[#F7FAF7] font-sans text-[#10291E]"
    >
      <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#DCEEE1]/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -left-40 h-[500px] w-[500px] rounded-full bg-[#E9E3D3]/50 blur-3xl" />

      <section className="relative z-10 flex min-h-screen w-full items-center justify-center px-6 py-12 lg:w-[55%] lg:px-12 xl:px-20">
        <div className="w-full max-w-[440px]">
          <Link href="/" className="mb-12 inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E2EAE3] bg-white p-2 shadow-sm">
              <img
                src="/images/saudi-emblem.png"
                alt="شعار المملكة العربية السعودية"
                className="h-full w-full object-contain"
              />
            </div>

            <div>
              <p className="text-sm font-black text-[#123B29]">
                منظومة الذكاء الاصطناعي
              </p>
              <p className="mt-1 text-[9px] font-bold tracking-[0.2em] text-[#A18A59]">
                ENTERPRISE INTELLIGENCE
              </p>
            </div>
          </Link>

          <div className="mb-9">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#DCE9DF] bg-white px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-[#087443]" />
              <span className="text-[10px] font-bold text-[#397451]">
                بوابة الدخول المؤسسية
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-[#123B29] sm:text-4xl">
              مرحباً بعودتك
            </h1>

            <p className="mt-4 text-sm leading-8 text-[#718076]">
              سجّل الدخول إلى مساحة العمل الخاصة بك،
              وواصل إدارة مهامك والاستفادة من أدوات المنظومة الذكية.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="mb-2.5 block text-sm font-bold text-[#284936]">
                البريد الإلكتروني
              </label>

              <div className="group relative">
                <Mail
                  size={19}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A49A] transition group-focus-within:text-[#087443]"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                  placeholder="name@company.com"
                  className="w-full rounded-2xl border border-[#E2EAE3] bg-white py-4 pl-4 pr-12 text-sm font-medium text-[#183D29] outline-none transition placeholder:text-[#AAB5AD] hover:border-[#B8D3BF] focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />
              </div>
            </div>

            <div>
              <label className="mb-2.5 block text-sm font-bold text-[#284936]">
                كلمة المرور
              </label>

              <div className="group relative">
                <Lock
                  size={19}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A49A] transition group-focus-within:text-[#087443]"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  placeholder="أدخل كلمة المرور"
                  className="w-full rounded-2xl border border-[#E2EAE3] bg-white py-4 pl-12 pr-12 text-sm font-medium text-[#183D29] outline-none transition placeholder:text-[#AAB5AD] hover:border-[#B8D3BF] focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A49A] transition hover:text-[#087443]"
                  aria-label={
                    showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                  }
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="-mt-3 flex justify-start">
              <Link
                href="/forgot-password"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#087443] transition hover:text-[#A18A59]"
              >
                نسيت كلمة المرور؟
                <ArrowLeft size={14} />
              </Link>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-7 text-red-700"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-l from-[#087443] to-[#064B30] px-6 py-4 text-sm font-extrabold text-white shadow-xl shadow-[#087443]/20 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[#087443]/25 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  جاري تسجيل الدخول...
                </>
              ) : (
                <>
                  تسجيل الدخول
                  <ArrowLeft
                    size={19}
                    className="transition group-hover:-translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 rounded-2xl border border-[#DCE9DF] bg-white p-5 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF6EF] text-[#087443]">
              <UserPlus size={21} />
            </div>

            <p className="text-sm font-bold text-[#284936]">
              ليس لديك حساب حتى الآن؟
            </p>

            <p className="mt-2 text-xs leading-6 text-[#84948A]">
              أنشئ حساب موظف جديد وابدأ طلب الانضمام إلى بيئة العمل المؤسسية.
            </p>

            <Link
              href="/register"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#087443]/20 bg-[#F2F8F3] px-5 py-3 text-sm font-extrabold text-[#087443] transition hover:border-[#087443] hover:bg-[#E6F2E9]"
            >
              إنشاء حساب جديد
              <ArrowLeft size={17} />
            </Link>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E3EBE4] bg-white/80 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF6EF] text-[#087443]">
              <ShieldCheck size={19} />
            </div>

            <div>
              <p className="text-xs font-extrabold text-[#315B43]">
                بيئة عمل مؤسسية
              </p>
              <p className="mt-1 text-[11px] leading-6 text-[#84948A]">
                بوابة موحدة للوصول إلى أدوات العمل والمعرفة المؤسسية.
              </p>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-between border-t border-[#E5ECE6] pt-6">
            <Link
              href="/"
              className="text-xs font-bold text-[#718076] transition hover:text-[#087443]"
            >
              العودة إلى الرئيسية
            </Link>

            <p className="text-[10px] font-medium text-[#A0ACA3]">
              © {new Date().getFullYear()} جميع الحقوق محفوظة
            </p>
          </div>
        </div>
      </section>

      <section className="relative hidden min-h-screen w-[45%] items-center justify-center overflow-hidden bg-gradient-to-br from-[#075638] via-[#06452E] to-[#03291B] lg:flex">
        <div className="pointer-events-none absolute -right-[220px] -top-[430px] h-[550px] w-[550px] rounded-full border border-white/[0.07]" />

        <div className="pointer-events-none absolute -bottom-[430px] -left-[220px] h-[550px] w-[550px] rounded-full border border-[#D9BD7B]/10" />

        <div className="absolute right-0 top-0 h-full w-full bg-[radial-gradient(circle_at_50%_45%,rgba(25,145,87,0.22),transparent_55%)]" />

        <div className="relative z-10 mx-auto max-w-xl -translate-y-6 px-22 text-center">
          <div className="mx-auto mb-10 flex h-32 w-32 items-center justify-center rounded-[34px] border border-[#D9BD7B]/25 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl">
            <img
              src="/images/saudi-emblem.png"
              alt="شعار المملكة العربية السعودية"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D9BD7B]/20 bg-white/[0.06] px-4 py-2">
            <Sparkles size={14} className="text-[#D9BD7B]" />
            <span className="text-[10px] font-bold tracking-[0.18em] text-[#E3D2A6]">
              ENTERPRISE INTELLIGENCE
            </span>
          </div>

          <h2 className="text-4xl font-black leading-[1.8] text-white xl:text-5xl">
            المعرفة تصنع
            <br />
            <span className="mt-3 inline-block text-[#D9BD7B]">
              مستقبل الأعمال
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-md text-sm leading-9 text-white/65">
            مساحة عمل موحدة تجمع المعرفة المؤسسية
            والوكلاء الذكيين وأدوات الأتمتة
            في تجربة واحدة مصممة لاحتياجات شركتك.
          </p>

          <div className="mt-12 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <Building2 className="mx-auto mb-3 text-[#D9BD7B]" size={23} />
              <p className="text-[11px] font-bold text-white/85">
                بيئة موحدة
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <Network className="mx-auto mb-3 text-[#D9BD7B]" size={23} />
              <p className="text-[11px] font-bold text-white/85">
                معرفة مترابطة
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <ShieldCheck className="mx-auto mb-3 text-[#D9BD7B]" size={23} />
              <p className="text-[11px] font-bold text-white/85">
                أمان مؤسسي
              </p>
            </div>
          </div>

          <div className="mx-auto mt-12 flex items-center justify-center gap-2 text-[10px] font-semibold text-white/40">
            <CheckCircle2 size={14} className="text-[#D9BD7B]" />
            بوابة الدخول الموحدة لموظفي الشركة
          </div>
        </div>
      </section>
    </main>
  );
}
