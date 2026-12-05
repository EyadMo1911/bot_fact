
"use client";

import { useState, type FormEvent } from "react";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Building2,
  Network,
  UserPlus,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type CountryCode = "EG" | "SA";

const countries = {
  EG: {
    name: "مصر",
    flag: "🇪🇬",
    dialCode: "+20",
  },
  SA: {
    name: "السعودية",
    flag: "🇸🇦",
    dialCode: "+966",
  },
};

function normalizePhone(
  input: string,
  country: CountryCode
): string | null {
  let digits = input.replace(/[^\d+]/g, "");

  if (!digits) return null;

  if (digits.includes("+") && !digits.startsWith("+")) {
    return null;
  }

  const onlyDigits = digits.replace(/\D/g, "");

  if (!onlyDigits) return null;

  if (country === "EG") {
    let nationalNumber = onlyDigits;

    if (digits.startsWith("+")) {
      if (!onlyDigits.startsWith("20")) return null;
      nationalNumber = onlyDigits.slice(2);
    } else if (onlyDigits.startsWith("0020")) {
      nationalNumber = onlyDigits.slice(4);
    } else if (onlyDigits.startsWith("20") && onlyDigits.length === 13) {
      nationalNumber = onlyDigits.slice(2);
    }

    if (
      nationalNumber.length !== 11 ||
      !/^01[0125]\d{8}$/.test(nationalNumber)
    ) {
      return null;
    }

    return `+20${nationalNumber.slice(1)}`;
  }

  if (country === "SA") {
    let nationalNumber = onlyDigits;

    if (digits.startsWith("+")) {
      if (!onlyDigits.startsWith("966")) return null;
      nationalNumber = onlyDigits.slice(3);
    } else if (onlyDigits.startsWith("00966")) {
      nationalNumber = onlyDigits.slice(5);
    } else if (onlyDigits.startsWith("966") && onlyDigits.length === 12) {
      nationalNumber = onlyDigits.slice(3);
    }

    if (nationalNumber.length === 10 && nationalNumber.startsWith("05")) {
      nationalNumber = nationalNumber.slice(1);
    }

    if (
      nationalNumber.length !== 9 ||
      !/^5\d{8}$/.test(nationalNumber)
    ) {
      return null;
    }

    return `+966${nationalNumber}`;
  }

  return null;
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<CountryCode>("EG");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const passwordRules = [
    {
      label: "8 أحرف على الأقل",
      valid: password.length >= 8,
    },
    {
      label: "حرف إنجليزي كبير (A-Z)",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "حرف إنجليزي صغير (a-z)",
      valid: /[a-z]/.test(password),
    },
    {
      label: "رقم واحد على الأقل (0-9)",
      valid: /[0-9]/.test(password),
    },
    {
      label: "رمز خاص واحد على الأقل (@#$!%&*)",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const isPasswordValid = passwordRules.every((rule) => rule.valid);

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isLoading) return;

    setErrorMessage("");
    setSuccessMessage("");

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(phone, country);

    if (fullName.trim().length < 3) {
      setErrorMessage("يرجى إدخال الاسم بالكامل.");
      return;
    }

    if (!normalizedEmail) {
      setErrorMessage("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }

    if (!normalizedPhone) {
      setErrorMessage(
        country === "EG"
          ? "رقم الهاتف المصري غير صحيح. أدخل رقم موبايل مكونًا من 11 رقمًا ويبدأ بـ 010 أو 011 أو 012 أو 015."
          : "رقم الهاتف السعودي غير صحيح. أدخل رقم موبايل مكونًا من 10 أرقام ويبدأ بـ 05."
      );
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage("كلمة المرور لا تستوفي جميع شروط الأمان.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("كلمتا المرور غير متطابقتين.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const { data: emailExists, error: emailCheckError } =
        await supabase.rpc("is_email_registered", {
          p_email: normalizedEmail,
        });

      if (emailCheckError) {
        throw new Error(
          "تعذر التحقق من البريد الإلكتروني. حاول مرة أخرى."
        );
      }

      if (emailExists) {
        throw new Error("هذا البريد الإلكتروني مسجل بالفعل.");
      }

      const { data: phoneExists, error: phoneCheckError } =
        await supabase.rpc("is_phone_registered", {
          p_phone: normalizedPhone,
        });

      if (phoneCheckError) {
        throw new Error(
          "تعذر التحقق من رقم الهاتف. حاول مرة أخرى."
        );
      }

      if (phoneExists) {
        throw new Error("رقم الهاتف مسجل بالفعل.");
      }

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: normalizedPhone,
          },
        },
      });

      if (error) {
        const message = error.message.toLowerCase();

        if (
          message.includes("already registered") ||
          message.includes("already exists") ||
          message.includes("user already")
        ) {
          throw new Error("هذا البريد الإلكتروني مسجل بالفعل.");
        }

        if (
          message.includes("password") &&
          (message.includes("weak") ||
            message.includes("strength"))
        ) {
          throw new Error(
            "كلمة المرور ضعيفة. يرجى اختيار كلمة مرور أقوى."
          );
        }

        if (message.includes("rate limit")) {
          throw new Error(
            "تم تجاوز الحد المسموح لإرسال رسائل البريد الإلكتروني. حاول لاحقًا."
          );
        }

        throw new Error(error.message);
      }

      if (!data.user) {
        throw new Error("تعذر إنشاء الحساب. حاول مرة أخرى.");
      }

      if (data.session) {
        await supabase.auth.signOut();
      }

      setSuccessMessage(
        "تم إرسال طلب إنشاء حسابك بنجاح. حسابك الآن قيد مراجعة الإدارة، وستتمكن من تسجيل الدخول بعد الموافقة."
      );

      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setConfirmPassword("");
      setCountry("EG");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء إنشاء الحساب. حاول مرة أخرى.";

      if (
        message.toLowerCase().includes("profiles_phone_unique_idx") ||
        message.toLowerCase().includes("duplicate key")
      ) {
        setErrorMessage("رقم الهاتف مسجل بالفعل.");
      } else {
        setErrorMessage(message);
      }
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
        <div className="w-full max-w-[460px]">

          {/* Brand */}
          <Link href="/" className="mb-10 inline-flex items-center gap-3">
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

          {/* Heading */}
          <div className="mb-8">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#DCE9DF] bg-white px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-[#087443]" />
              <span className="text-[10px] font-bold text-[#397451]">
                طلب انضمام جديد
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-[#123B29] sm:text-4xl">
              إنشاء حساب موظف
            </h1>

            <p className="mt-4 text-sm leading-8 text-[#718076]">
              أدخل بياناتك لإنشاء حساب جديد في بيئة العمل المؤسسية.
              سيتم مراجعة طلبك من قِبل إدارة النظام قبل تفعيل الحساب.
            </p>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleRegister} className="space-y-5">

            {/* Full Name */}
            <div>
              <label className="mb-2 block text-sm font-bold text-[#284936]">
                الاسم بالكامل
              </label>

              <div className="group relative">
                <User
                  size={19}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A49A] transition group-focus-within:text-[#087443]"
                />

                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={3}
                  autoComplete="name"
                  placeholder="أدخل اسمك بالكامل"
                  className="w-full rounded-2xl border border-[#E2EAE3] bg-white py-4 pl-4 pr-12 text-sm font-medium text-[#183D29] outline-none transition placeholder:text-[#AAB5AD] hover:border-[#B8D3BF] focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-bold text-[#284936]">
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
                  required
                  autoComplete="email"
                  placeholder="name@company.com"
                  className="w-full rounded-2xl border border-[#E2EAE3] bg-white py-4 pl-4 pr-12 text-sm font-medium text-[#183D29] outline-none transition placeholder:text-[#AAB5AD] hover:border-[#B8D3BF] focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="mb-2 block text-sm font-bold text-[#284936]">
                رقم الهاتف
              </label>

              <div className="flex gap-2">

                {/* Country Selector */}
                <div className="relative w-[175px] shrink-0">
                  <select
                    value={country}
                    onChange={(e) =>
                      setCountry(e.target.value as CountryCode)
                    }
                    className="h-full w-full appearance-none rounded-2xl border border-[#E2EAE3] bg-white py-4 pl-8 pr-3 text-sm font-bold text-[#183D29] outline-none transition hover:border-[#B8D3BF] focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                  >
                    <option value="EG">🇪🇬 مصر (+20)</option>
                    <option value="SA">🇸🇦 السعودية (+966)</option>
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A49A]"
                  />
                </div>

                {/* Phone Input */}
                <div className="group relative min-w-0 flex-1">
                  <Phone
                    size={19}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A49A] transition group-focus-within:text-[#087443]"
                  />

                  <input
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    autoComplete="tel"
                    placeholder={
                      country === "EG"
                        ? "011248968475"
                        : "0512345678"
                    }
                    className="w-full rounded-2xl border border-[#E2EAE3] bg-white py-4 pl-3 pr-12 text-sm font-medium text-[#183D29] outline-none transition placeholder:text-[#AAB5AD] hover:border-[#B8D3BF] focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                  />
                </div>
              </div>

              <p className="mt-2 text-[11px] leading-6 text-[#84948A]">
                {country === "EG"
                  ? "مصر: أدخل رقم موبايل من 11 رقمًا يبدأ بـ 010 أو 011 أو 012 أو 015. سيتم حفظه بصيغة +20."
                  : "السعودية: أدخل رقم موبايل من 10 أرقام يبدأ بـ 05. سيتم حفظه بصيغة +966."}
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-bold text-[#284936]">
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
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="أدخل كلمة مرور قوية"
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

              {password.length > 0 && (
                <div className="mt-3 rounded-xl border border-[#E2EAE3] bg-white p-3">
                  <p className="mb-2 text-xs font-extrabold text-[#315B43]">
                    شروط كلمة المرور:
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {passwordRules.map((rule) => (
                      <div
                        key={rule.label}
                        className={`flex items-center gap-2 text-[11px] font-medium ${
                          rule.valid
                            ? "text-[#087443]"
                            : "text-[#9AA69D]"
                        }`}
                      >
                        <CheckCircle2 size={14} />
                        {rule.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-2 block text-sm font-bold text-[#284936]">
                تأكيد كلمة المرور
              </label>

              <div className="group relative">
                <Lock
                  size={19}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A49A] transition group-focus-within:text-[#087443]"
                />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="أعد إدخال كلمة المرور"
                  className="w-full rounded-2xl border border-[#E2EAE3] bg-white py-4 pl-12 pr-12 text-sm font-medium text-[#183D29] outline-none transition placeholder:text-[#AAB5AD] hover:border-[#B8D3BF] focus:border-[#087443] focus:ring-4 focus:ring-[#087443]/10"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A49A] transition hover:text-[#087443]"
                  aria-label={
                    showConfirmPassword
                      ? "إخفاء كلمة المرور"
                      : "إظهار كلمة المرور"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-7 text-red-700"
              >
                {errorMessage}
              </div>
            )}

            {/* Success */}
            {successMessage && (
              <div
                role="status"
                className="rounded-xl border border-green-200 bg-green-50 px-4 py-4 text-sm font-medium leading-8 text-green-800"
              >
                <div className="mb-2 flex items-center gap-2 font-extrabold">
                  <CheckCircle2 size={19} />
                  تم إرسال طلب التسجيل
                </div>
                {successMessage}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-l from-[#087443] to-[#064B30] px-6 py-4 text-sm font-extrabold text-white shadow-xl shadow-[#087443]/20 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[#087443]/25 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  جاري إنشاء الحساب...
                </>
              ) : (
                <>
                  إنشاء حساب الموظف
                  <UserPlus size={19} />
                </>
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-6 rounded-2xl border border-[#E3EBE4] bg-white p-4 text-center">
            <p className="text-sm text-[#718076]">
              لديك حساب بالفعل؟
            </p>

            <Link
              href="/login"
              className="mt-2 inline-flex items-center gap-2 text-sm font-extrabold text-[#087443] transition hover:text-[#064B30]"
            >
              تسجيل الدخول
              <ArrowLeft size={16} />
            </Link>
          </div>

          {/* Security Note */}
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E3EBE4] bg-white/80 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF6EF] text-[#087443]">
              <ShieldCheck size={19} />
            </div>

            <div>
              <p className="text-xs font-extrabold text-[#315B43]">
                موافقة الإدارة مطلوبة
              </p>
              <p className="mt-1 text-[11px] leading-6 text-[#84948A]">
                لن تتمكن من الدخول إلى مساحة العمل إلا بعد مراجعة طلبك والموافقة عليه.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 flex items-center justify-between border-t border-[#E5ECE6] pt-6">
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

      {/* Branding Section */}
      <section className="relative hidden min-h-screen w-[45%] items-center justify-center overflow-hidden bg-gradient-to-br from-[#075638] via-[#06452E] to-[#03291B] lg:flex">

        <div className="pointer-events-none absolute -right-[220px] -top-[430px] h-[550px] w-[550px] rounded-full border border-white/[0.07]" />

        <div className="pointer-events-none absolute -bottom-[430px] -left-[220px] h-[550px] w-[550px] rounded-full border border-[#D9BD7B]/10" />

        <div className="pointer-events-none absolute right-0 top-0 h-full w-full bg-[radial-gradient(circle_at_50%_45%,rgba(25,145,87,0.22),transparent_55%)]" />

        {/* Content */}
        <div className="relative z-10 mx-auto w-full max-w-xl -translate-y-8 px-12 text-center">

          {/* Saudi Emblem */}
          <div className="mx-auto mb-8 flex h-32 w-32 items-center justify-center rounded-[34px] border border-[#D9BD7B]/25 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl">
            <img
              src="/images/saudi-emblem.png"
              alt="شعار المملكة العربية السعودية"
              className="h-full w-full object-contain"
            />
          </div>

          {/* Brand Label */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D9BD7B]/20 bg-white/[0.06] px-4 py-2">
            <Sparkles size={14} className="text-[#D9BD7B]" />
            <span className="text-[10px] font-bold tracking-[0.18em] text-[#E3D2A6]">
              ENTERPRISE INTELLIGENCE
            </span>
          </div>

          {/* Heading */}
          <h2 className="text-4xl font-black leading-[1.5] text-white xl:text-5xl">
            انضم إلى
            <span className="block h-4" />
            <span className="text-[#D9BD7B]">
              بيئة العمل الذكية
            </span>
          </h2>

          {/* Description */}
          <p className="mx-auto mt-6 max-w-md text-sm leading-9 text-white/65">
            أنشئ حسابك للوصول إلى المعرفة المؤسسية
            والوكلاء الذكيين وأدوات الأتمتة
            بعد اعتماد طلب الانضمام من الإدارة.
          </p>

          {/* Benefits */}
          <div className="mt-10 grid grid-cols-3 gap-3">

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

          {/* Bottom Note */}
          <div className="mx-auto mt-10 flex items-center justify-center gap-2 text-[10px] font-semibold text-white/40">
            <CheckCircle2 size={14} className="text-[#D9BD7B]" />
            طلبات التسجيل تخضع لمراجعة الإدارة
          </div>

        </div>
      </section>
    </main>
  );
}
