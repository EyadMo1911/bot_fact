
import Link from "next/link";
import {
  Bot,
  ArrowLeft,
  ShieldCheck,
  Database,
  Users,
  FileText,
  BrainCircuit,
  Workflow,
  Building2,
  LockKeyhole,
  ChevronLeft,
  ChartNoAxesCombined,
  MessageSquareText,
  Network,
  Zap,
  Landmark,
  Globe2,
} from "lucide-react";

const features = [
  {
    icon: Bot,
    title: "إنشاء الوكلاء الذكيين",
    desc: "أنشئ وكلاء ذكاء اصطناعي مخصصين لمختلف المهام والأقسام، مع إمكانية تخصيص شخصية كل وكيل وطريقة استجابته.",
    number: "01",
  },
  {
    icon: Database,
    title: "مكتبة المعرفة المؤسسية",
    desc: "إدارة مركزية لمعلومات الشركة ومستنداتها، تتيح للوكلاء الوصول إلى مصادر المعرفة المعتمدة.",
    number: "02",
  },
  {
    icon: Users,
    title: "إدارة المستخدمين والصلاحيات",
    desc: "بيئة عمل منظمة تتيح تحديد صلاحيات الموظفين والتحكم في الوصول إلى الأدوات والبيانات.",
    number: "03",
  },
  {
    icon: MessageSquareText,
    title: "مساعدات ذكية متخصصة",
    desc: "أنشئ مساعدين لخدمة العملاء والحجوزات والعمرة والاستفسارات الداخلية وفق احتياجات العمل.",
    number: "04",
  },
  {
    icon: Globe2,
    title: "تواصل متعدد اللغات",
    desc: "تقديم تجارب تواصل ذكية تدعم العربية والإنجليزية ولغات أخرى لخدمة مختلف العملاء.",
    number: "05",
  },
  {
    icon: ShieldCheck,
    title: "حوكمة وأمان مؤسسي",
    desc: "إدارة آمنة للبيانات والمستندات، مع تنظيم الوصول إلى المعلومات وفق صلاحيات العمل.",
    number: "06",
  },
];

const workflow = [
  {
    icon: FileText,
    title: "مصادر المعرفة",
    desc: "إضافة مستندات وملفات الشركة وتنظيمها داخل مكتبة مركزية.",
  },
  {
    icon: BrainCircuit,
    title: "بناء الوكيل",
    desc: "اختيار المهام وتحديد التعليمات وربط الوكيل بمصادر المعرفة.",
  },
  {
    icon: Workflow,
    title: "التشغيل والتكامل",
    desc: "تجهيز الوكيل للاستخدام وربطه بسير العمل والأدوات المطلوبة.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "الإدارة والمتابعة",
    desc: "متابعة الاستخدام وإدارة الوكلاء وتطوير أدائهم باستمرار.",
  },
];

export default function LandingPage() {
  return (
    <main
      dir="rtl"
      className="min-h-screen overflow-hidden bg-[#F7FAF7] text-[#10291E] font-sans selection:bg-[#087443] selection:text-white"
    >
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[#E8EFE9] bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[82px] max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#087443] to-[#064B30] shadow-lg shadow-[#087443]/20">
              <Bot size={27} className="text-white" />
              <div className="absolute -bottom-2 -left-2 h-6 w-6 rounded-full bg-[#C9A45C]/70 blur-sm" />
            </div>

            <div>
              <h1 className="text-[17px] font-extrabold tracking-tight text-[#123B29]">
                منظومة الذكاء الاصطناعي
              </h1>
              <p className="mt-0.5 text-[9px] font-bold tracking-[0.22em] text-[#9A8151]">
                ENTERPRISE INTELLIGENCE
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-9 text-[13px] font-semibold text-[#617369] md:flex">
            <a href="#features" className="transition hover:text-[#087443]">
              الإمكانيات
            </a>
            <a href="#workflow" className="transition hover:text-[#087443]">
              آلية العمل
            </a>
            <a href="#about" className="transition hover:text-[#087443]">
              عن المنظومة
            </a>
          </nav>

          <div className="flex items-center gap-4">
            

            <Link
              href="/login"
              className="group flex items-center gap-2 rounded-xl bg-[#087443] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#087443]/15 transition hover:-translate-y-0.5 hover:bg-[#065C35]"
            >
              تسجيل الدخول  

              <ArrowLeft size={16} className="transition group-hover:-translate-x-1" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate overflow-hidden pt-24 pb-28 lg:pt-32 lg:pb-36">
        <div className="pointer-events-none absolute -right-48 -top-48 -z-10 h-[650px] w-[650px] rounded-full bg-[#DCEEE1]/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-64 -left-40 -z-10 h-[600px] w-[600px] rounded-full bg-[#E9E3D3]/40 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Hero content */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D9E9DD] bg-white/80 px-4 py-2 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2D9B64] opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#087443]" />
              </span>
              <span className="text-[11px] font-bold tracking-wide text-[#286445]">
                بيئة عمل رقمية داخلية • مخصصة لموظفي الشركة
              </span>
            </div>

            <div className="space-y-5">
              <h2 className="text-4xl font-black leading-[2] tracking-tight text-[#10291E] sm:text-5xl lg:text-[58px]">
                مستقبل العمل يبدأ
                
                <br />
                <span className="block h-4" />
               من{" "}
              <span className="relative inline-block pb-2 text-[#087443]">
              
                الذكاء الاصطناعي
                
              </span>
              </h2>

              <p className="max-w-xl text-[16px] leading-[2.1] text-[#64766B] lg:text-[18px]">
                منظومة مؤسسية متكاملة تمكّن فرق العمل من إنشاء وإدارة وكلاء
                الذكاء الاصطناعي، والاستفادة من المعرفة المؤسسية، وتحويل
                المهام اليومية إلى عمليات أكثر ذكاءً وكفاءة.
              </p>
            </div>

            <div className="flex flex-col gap-4 pt-2 sm:flex-row">
              <Link
                href="/login"
                className="group flex items-center justify-center gap-3 rounded-xl bg-gradient-to-l from-[#087443] to-[#075A36] px-8 py-4 text-base font-bold text-white shadow-xl shadow-[#087443]/20 transition hover:-translate-y-1 hover:shadow-2xl"
              >
                الدخول إلى المنظومة
                <ArrowLeft size={19} className="transition group-hover:-translate-x-1" />
              </Link>

              <a
                href="#features"
                className="flex items-center justify-center gap-2 rounded-xl border border-[#DDE8DF] bg-white px-8 py-4 text-sm font-bold text-[#315B43] transition hover:border-[#087443] hover:bg-[#F4FAF5]"
              >
                استكشف الإمكانيات
                <ChevronLeft size={18} />
              </a>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 border-t border-[#E7EEE8] pt-7">
              <div className="flex items-center gap-2">
                <ShieldCheck size={19} className="text-[#087443]" />
                <span className="text-xs font-semibold text-[#617369]">
                  بيئة عمل مؤسسية
                </span>
              </div>

              <div className="flex items-center gap-2">
                <LockKeyhole size={18} className="text-[#087443]" />
                <span className="text-xs font-semibold text-[#617369]">
                  صلاحيات وصول منظمة
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Zap size={18} className="text-[#B18B43]" />
                <span className="text-xs font-semibold text-[#617369]">
                  عمليات أكثر كفاءة
                </span>
              </div>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -inset-5 rounded-[40px] bg-gradient-to-br from-[#087443]/15 via-transparent to-[#C9A45C]/20 blur-2xl" />

            <div className="relative overflow-hidden rounded-[30px] border border-[#E2EAE3] bg-white p-3 shadow-[0_30px_100px_-35px_rgba(16,61,37,0.28)]">
              {/* Visual top bar */}
              <div className="flex items-center justify-between border-b border-[#EDF1ED] px-5 py-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-[#28A66A]" />
                  <span className="text-[11px] font-bold text-[#587064]">
                    CORPORATE WORKSPACE
                  </span>
                </div>

                <div className="rounded-lg bg-[#F0F6F1] px-3 py-1.5 text-[10px] font-bold text-[#087443]">
                  INTERNAL SYSTEM
                </div>
              </div>

              {/* Main visual */}
              <div className="relative m-2 overflow-hidden rounded-[23px] bg-gradient-to-br from-[#073E2A] via-[#075637] to-[#0B7650] px-7 py-12 text-center sm:px-10">
                <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/10" />
                <div className="absolute -right-10 -top-14 h-52 w-52 rounded-full border border-white/10" />
                <div className="absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-[#C9A45C]/10 blur-2xl" />

                <div className="relative z-10">
                  {/* Saudi emblem image */}
                  <div className="mx-auto mt-5 mb-7 flex h-24 w-24 items-center justify-center rounded-[28px] border border-[#D9BD7B]/25 bg-white/[0.07] p-3 shadow-lg backdrop-blur-xl">
                    <img
                      src="/images/saudi-emblem.png"
                      alt="شعار المملكة العربية السعودية"
                      className="h-full w-full object-contain"
                    />
                  </div>


                  <p className="mb-3 text-[11px] font-bold tracking-[0.25em] text-[#D8C28D]">
                    INTEGRATED WORKSPACE
                  </p>

                  <h3 className="text-3xl font-black text-white">
                    اعمل بذكاء أكثر
                  </h3>

                  <p className="mx-auto mt-4 max-w-xs text-sm leading-8 text-white/65">
                    اجمع المعرفة، أنشئ الوكلاء، وامنح فريقك أدوات ذكية
                    ترتقي بمستوى العمل المؤسسي.
                  </p>

                  <div className="mx-auto mt-9 grid max-w-sm grid-cols-3 gap-3">
                    {[
                      { icon: Bot, label: "الوكلاء" },
                      { icon: Database, label: "المعرفة" },
                      { icon: Workflow, label: "الأتمتة" },
                    ].map((item, index) => (
                      <div
                        key={index}
                        className="rounded-2xl border border-white/10 bg-white/[0.07] px-2 py-4 backdrop-blur-sm"
                      >
                        <item.icon
                          className="mx-auto mb-2 text-[#E3C681]"
                          size={23}
                        />
                        <p className="text-[11px] font-bold text-white/85">
                          {item.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom strip */}
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F6F1]">
                    <Landmark size={19} className="text-[#087443]" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#244936]">
                      حلول مؤسسية متكاملة
                    </p>
                    <p className="text-[9px] text-[#84948A]">
                      Corporate Operations
                    </p>
                  </div>
                </div>

                <ShieldCheck size={23} className="text-[#B39453]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Corporate identity strip */}
      <section
        id="about"
        className="relative overflow-hidden bg-gradient-to-l from-[#064B30] via-[#087443] to-[#075B38]"
      >
        <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full border border-white/10" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-7 px-6 py-9 sm:grid-cols-3 sm:gap-4">
          <div className="flex items-center justify-center gap-3 sm:border-l sm:border-white/15">
            <Building2 size={26} className="text-[#E3C681]" />
            <div>
              <p className="text-sm font-extrabold text-white">
                بيئة مؤسسية موحدة
              </p>
              <p className="mt-1 text-[11px] text-white/60">
                Integrated Corporate Environment
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 sm:border-l sm:border-white/15">
            <Network size={26} className="text-[#E3C681]" />
            <div>
              <p className="text-sm font-extrabold text-white">
                معرفة مترابطة
              </p>
              <p className="mt-1 text-[11px] text-white/60">
                Connected Business Knowledge
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <ShieldCheck size={26} className="text-[#E3C681]" />
            <div>
              <p className="text-sm font-extrabold text-white">
                إدارة ذكية وآمنة
              </p>
              <p className="mt-1 text-[11px] text-white/60">
                Secure Intelligent Operations
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-[#F7FAF7] py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-16 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-[2px] w-8 bg-[#C9A45C]" />
                <span className="text-xs font-extrabold tracking-widest text-[#987C43]">
                  CORPORATE CAPABILITIES
                </span>
              </div>

              <h2 className="text-3xl font-black leading-relaxed text-[#123B29] sm:text-4xl">
                منظومة واحدة،
                <span className="text-[#087443]"> إمكانيات بلا حدود</span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-8 text-[#718076]">
                مجموعة متكاملة من الأدوات الذكية المصممة لتطوير طريقة
                العمل وإدارة المعرفة ورفع كفاءة العمليات اليومية.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              
              const dark = index % 2 === 0;

              return (
                <div
                  key={feature.number}
                  className={`group relative overflow-hidden rounded-[22px] border p-8 transition-all duration-300 hover:-translate-y-1 ${
                    dark
                      ? "border-[#087443] bg-gradient-to-br from-[#087443] to-[#064B30] text-white hover:shadow-[0_20px_50px_-25px_rgba(8,116,67,0.5)]"
                      : "border-[#E5EDE6] bg-white text-[#183D29] hover:border-[#B8D8C0] hover:shadow-[0_20px_50px_-25px_rgba(8,116,67,0.22)]"
                  }`}
                >
                  <div
                    className={`absolute left-6 top-6 text-[11px] font-black tracking-widest ${
                      dark ? "text-white/35" : "text-[#D5DFD7]"
                    }`}
                  >
                    {feature.number}
                  </div>

                  <div
                    className={`mb-7 flex h-[58px] w-[58px] items-center justify-center rounded-2xl transition-all duration-300 ${
                      dark
                        ? "bg-white/10 text-[#E3C681] group-hover:bg-[#D9BD7B] group-hover:text-[#064B30]"
                        : "bg-[#EDF6EF] text-[#087443] group-hover:bg-[#087443] group-hover:text-white"
                    }`}
                  >
                    <feature.icon size={27} strokeWidth={1.8} />
                  </div>

                  <h3
                    className={`mb-3 text-lg font-extrabold ${
                      dark ? "text-white" : "text-[#183D29]"
                    }`}
                  >
                    {feature.title}
                  </h3>

                  <p
                    className={`text-[13px] leading-8 ${
                      dark ? "text-white/70" : "text-[#78867D]"
                    }`}
                  >
                    {feature.desc}
                  </p>

                  <div
                    className={`mt-7 h-[2px] w-9 rounded-full transition-all duration-300 group-hover:w-16 ${
                      dark ? "bg-[#D9BD7B]" : "bg-[#C9A45C]"
                    }`}
                  />

                  {dark && (
                    <div className="pointer-events-none absolute -bottom-16 -left-12 h-40 w-40 rounded-full border border-white/10" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section
        id="workflow"
        className="relative overflow-hidden bg-[#0B3E2B] py-24 lg:py-28"
      >
        <div className="pointer-events-none absolute -left-32 -top-40 h-96 w-96 rounded-full bg-[#C9A45C]/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-32 -bottom-40 h-96 w-96 rounded-full bg-[#15915C]/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2">
              <Workflow size={15} className="text-[#D6B66F]" />
              <span className="text-[10px] font-bold tracking-widest text-[#E3D2A6]">
                HOW IT WORKS
              </span>
            </div>

            <h2 className="text-3xl font-black leading-relaxed text-white sm:text-4xl">
              من المعرفة إلى
              <span className="text-[#D9BD7B]"> الذكاء</span>
            </h2>

            <p className="mt-4 text-sm leading-8 text-white/55">
              دورة عمل متكاملة تساعد الموظفين على تحويل بيانات الشركة
              إلى مساعدين أذكياء يخدمون أهداف العمل.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {workflow.map((step, index) => (
              <div key={index} className="relative">
                <div className="h-full rounded-2xl border border-white/10 bg-white/[0.05] p-7 transition hover:-translate-y-1 hover:bg-white/[0.09]">
                  <div className="mb-7 flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D9BD7B]/20 bg-[#D9BD7B]/10 text-[#D9BD7B]">
                      <step.icon size={26} />
                    </div>
                    <span className="text-2xl font-black text-white/15">
                      0{index + 1}
                    </span>
                  </div>

                  <h3 className="mb-3 text-base font-extrabold text-white">
                    {step.title}
                  </h3>

                  <p className="text-xs leading-8 text-white/55">
                    {step.desc}
                  </p>
                </div>

                {index !== workflow.length - 1 && (
                  <ChevronLeft
                    size={20}
                    className="absolute -left-[14px] top-1/2 z-10 hidden -translate-y-1/2 text-[#D9BD7B] lg:block"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link
              href="/login"
              className="group inline-flex items-center gap-3 rounded-xl bg-[#D6B66F] px-8 py-4 text-sm font-extrabold text-[#153C29] shadow-lg transition hover:-translate-y-1 hover:bg-[#E6C987]"
            >
              ابدأ رحلتك داخل المنظومة
              <ArrowLeft
                size={17}
                className="transition group-hover:-translate-x-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E7EEE8] bg-white">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="flex flex-col items-center justify-between gap-7 md:flex-row">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#087443]">
                <Bot size={24} className="text-white" />
              </div>

              <div>
                <p className="text-sm font-extrabold text-[#173D2A]">
                  منظومة الذكاء الاصطناعي
                </p>
                <p className="mt-1 text-[9px] font-bold tracking-widest text-[#A18A59]">
                  ENTERPRISE AI
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 text-[11px] font-semibold text-[#77867C]">
              <a href="#features" className="transition hover:text-[#087443]">
                الإمكانيات
              </a>
              <a href="#workflow" className="transition hover:text-[#087443]">
                آلية العمل
              </a>
              <Link href="/login" className="transition hover:text-[#087443]">
                دخول الموظفين
              </Link>
            </div>

            <div className="text-center md:text-left">
              <p className="text-[11px] font-semibold text-[#89968D]">
                © {new Date().getFullYear()} جميع الحقوق محفوظة.
              </p>
              <p className="mt-1 text-[9px] text-[#B0B9B2]">
                حلول مؤسسية متكاملة
              </p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
