
"use client";

import { Suspense, useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bot,
  LayoutDashboard,
  Users,
  Database,
  LogOut,
  Search,
  Bell,
  MessageSquare,
  ShieldCheck,
  Menu,
  X,
  UserRound,
  CheckCircle2,
} from "lucide-react";

import { getUser, logout, User } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

type NavigationItem = {
  label: string;
  href: string;
  icon: typeof Bot;
  adminOnly?: boolean;
  section?: string;
};

function DashboardLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [globalSearch, setGlobalSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const [searchResults, setSearchResults] = useState<{
    employees: any[];
    bots: any[];
    files: any[];
    conversations: any[];
  }>({ employees: [], bots: [], files: [], conversations: [] });

  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;

    async function checkAuthentication() {
      try {
        const currentUser = await getUser();

        if (!isMounted) return;

        if (!currentUser) {
          router.replace("/login");
          return;
        }

        setUser(currentUser);
      } catch (error) {
        console.error("Authentication error:", error);

        if (isMounted) {
          router.replace("/login");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    checkAuthentication();

    return () => {
      isMounted = false;
    };
  }, [router]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }

      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setSearchResults({
          employees: [],
          bots: [],
          files: [],
          conversations: [],
        });
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const term = globalSearch.trim();

    if (!term || !user) {
      setSearchResults({
        employees: [],
        bots: [],
        files: [],
        conversations: [],
      });
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);

      try {
        const supabase = createClient();
        const isAdmin = user.role === "ADMIN";

        let botQuery = supabase
          .from("bots")
          .select("id, name")
          .ilike("name", `%${term}%`)
          .limit(4);

        if (!isAdmin) {
          botQuery = botQuery.eq("owner_id", user.id);
        }

        const { data: botsData } = await botQuery;

        let fileQuery = supabase
          .from("knowledge_files")
          .select("id, file_name")
          .ilike("file_name", `%${term}%`)
          .limit(4);

        if (!isAdmin) {
          fileQuery = fileQuery.eq("owner_id", user.id);
        }

        const { data: filesData } = await fileQuery;

        let employeesData: any[] = [];

        if (isAdmin) {
          const { data } = await supabase
            .from("profiles")
            .select("id, full_name")
            .ilike("full_name", `%${term}%`)
            .limit(4);

          employeesData = data || [];
        }

        let convQuery = supabase
          .from("conversations")
          .select("id, title, bot_id")
          .ilike("title", `%${term}%`)
          .limit(4);

        if (!isAdmin) {
          convQuery = convQuery.eq("owner_id", user.id);
        }

        const { data: convsData } = await convQuery;

        setSearchResults({
          employees: employeesData,
          bots: botsData || [],
          files: filesData || [],
          conversations: convsData || [],
        });
      } catch (error) {
        console.error("Global search error:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [globalSearch, user]);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      setIsLoggingOut(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#F8FBF8]"
      >
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#087443]/20 border-t-[#087443]" />
          <p className="mt-4 text-sm font-bold text-[#315B43]">
            جاري التحقق من صلاحيات الدخول...
          </p>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "ADMIN";
  const displayName = user.name?.trim() || "مستخدم";
  const userInitial = displayName.charAt(0) || "م";

  const navigationItems: NavigationItem[] = [
    {
      label: "الرئيسية",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "إدارة الموظفين",
      href: "/dashboard?section=employees",
      icon: Users,
      adminOnly: true,
      section: "employees",
    },
    {
      label: "قاعدة المعرفة المركزية",
      href: "/dashboard?section=knowledge",
      icon: Database,
      adminOnly: true,
      section: "knowledge",
    },
    {
      label: "الوكلاء (البوتات)",
      href: "/dashboard?section=bots",
      icon: Bot,
      section: "bots",
    },
    {
      label: "المحادثات",
      href: "/dashboard?section=conversations",
      icon: MessageSquare,
      section: "conversations",
    },
    {
      label: "حسابي",
      href: "/dashboard?section=profile",
      icon: UserRound,
      section: "profile",
    },
  ];

  const visibleItems = navigationItems.filter(
    (item) => !item.adminOnly || isAdmin
  );

  const currentSection = searchParams.get("section");

  function isActive(item: NavigationItem) {
    if (!item.section) {
      return pathname === "/dashboard" && !currentSection;
    }

    return pathname === "/dashboard" && currentSection === item.section;
  }

  function renderNavigation(mobile = false) {
    return visibleItems.map((item) => {
      const Icon = item.icon;
      const active = isActive(item);

      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => {
            if (mobile) setMobileMenuOpen(false);
          }}
          aria-current={active ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 transition ${
            active
              ? "bg-white/10 font-bold text-white"
              : "font-medium text-white/60 hover:bg-white/5 hover:text-white"
          }`}
        >
          <Icon size={20} />
          <span>{item.label}</span>
        </Link>
      );
    });
  }

  return (
    <div className="flex min-h-screen bg-[#F8FBF8]" dir="rtl">
      <aside className="hidden w-64 shrink-0 flex-col border-l border-white/10 bg-[#0B1F17] text-white md:flex">
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 px-6">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              isAdmin ? "bg-[#C9A227]" : "bg-[#006C35]"
            }`}
          >
            {isAdmin ? (
              <ShieldCheck size={24} className="text-white" />
            ) : (
              <Bot size={24} className="text-white" />
            )}
          </div>

          <div>
            <span className="block text-lg font-bold text-white">
              {isAdmin ? "لوحة الإدارة" : "مساحة العمل"}
            </span>
            <span className="text-[10px] text-white/50">
              {isAdmin ? "ADMIN" : "EMPLOYEE"}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto p-4">
          {renderNavigation()}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
          >
            <LogOut size={20} />
            {isLoggingOut ? "جاري تسجيل الخروج..." : "تسجيل الخروج"}
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/40"
          />

          <aside className="absolute right-0 top-0 flex h-full w-72 max-w-[85%] flex-col bg-[#0B1F17] text-white shadow-xl">
            <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    isAdmin ? "bg-[#C9A227]" : "bg-[#006C35]"
                  }`}
                >
                  {isAdmin ? (
                    <ShieldCheck size={24} className="text-white" />
                  ) : (
                    <Bot size={24} className="text-white" />
                  )}
                </div>

                <div>
                  <p className="font-bold text-white">
                    {isAdmin ? "لوحة الإدارة" : "مساحة العمل"}
                  </p>
                  <p className="text-[10px] text-white/50">
                    {isAdmin ? "ADMIN" : "EMPLOYEE"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="إغلاق القائمة"
                className="rounded-lg p-2 hover:bg-white/10"
              >
                <X size={22} />
              </button>
            </div>

            <nav className="flex-1 space-y-2 overflow-y-auto p-4">
              {renderNavigation(true)}
            </nav>

            <div className="shrink-0 border-t border-white/10 p-4">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
              >
                <LogOut size={20} />
                {isLoggingOut ? "جاري تسجيل الخروج..." : "تسجيل الخروج"}
              </button>
            </div>
          </aside>
        </div>
      )}

      <main className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 bg-[#0B1F17] px-4 text-white sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="rounded-lg p-2 text-white transition hover:bg-white/10 md:hidden"
            >
              <Menu size={23} />
            </button>

            <div className="relative hidden w-96 sm:block" ref={searchRef}>
              <Search
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40"
                size={18}
              />

              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="ابحث عن موظف، بوت، ملف، أو محادثة..."
                className="w-full rounded-lg border border-white/10 bg-white/5 py-2.5 pl-4 pr-10 text-sm text-white placeholder-white/30 focus:border-white/30 focus:outline-none"
              />

              {globalSearch.trim() && (
                <div className="absolute left-0 z-50 mt-2 w-full overflow-hidden rounded-xl border border-gray-100 bg-white text-gray-800 shadow-xl">
                  <div className="max-h-[400px] overflow-y-auto">
                    {isSearching ? (
                      <div className="p-4 text-center text-sm text-gray-500">
                        جاري البحث...
                      </div>
                    ) : (
                      <>
                        {searchResults.employees.length > 0 && (
                          <div className="border-b border-gray-50 pb-2">
                            <div className="px-4 py-2 text-xs font-bold text-gray-400">
                              الموظفون
                            </div>

                            {searchResults.employees.map((emp) => (
                              <button
                                key={emp.id}
                                onClick={() => {
                                  setGlobalSearch("");
                                  router.push(
                                    `/dashboard?section=employees&search=${emp.id}`
                                  );
                                }}
                                className="flex w-full items-center gap-2 px-4 py-2 text-right text-sm hover:bg-gray-50"
                              >
                                <Users size={16} className="text-blue-500" />
                                {emp.full_name}
                              </button>
                            ))}
                          </div>
                        )}

                        {searchResults.bots.length > 0 && (
                          <div className="border-b border-gray-50 pb-2">
                            <div className="px-4 py-2 text-xs font-bold text-gray-400">
                              البوتات
                            </div>

                            {searchResults.bots.map((bot) => (
                              <button
                                key={bot.id}
                                onClick={() => {
                                  setGlobalSearch("");
                                  router.push(
                                    `/dashboard?section=bots&search=${bot.id}`
                                  );
                                }}
                                className="flex w-full items-center gap-2 px-4 py-2 text-right text-sm hover:bg-gray-50"
                              >
                                <Bot size={16} className="text-green-500" />
                                {bot.name}
                              </button>
                            ))}
                          </div>
                        )}

                        {searchResults.files.length > 0 && (
                          <div className="border-b border-gray-50 pb-2">
                            <div className="px-4 py-2 text-xs font-bold text-gray-400">
                              ملفات المعرفة
                            </div>

                            {searchResults.files.map((file) => (
                              <button
                                key={file.id}
                                onClick={() => {
                                  setGlobalSearch("");
                                  router.push(`/dashboard/file?id=${file.id}`);
                                }}
                                className="flex w-full items-center gap-2 px-4 py-2 text-right text-sm hover:bg-gray-50"
                              >
                                <Database
                                  size={16}
                                  className="text-purple-500"
                                />
                                {file.file_name}
                              </button>
                            ))}
                          </div>
                        )}

                        {searchResults.conversations.length > 0 && (
                          <div className="pb-2">
                            <div className="px-4 py-2 text-xs font-bold text-gray-400">
                              المحادثات
                            </div>

                            {searchResults.conversations.map((conv) => (
                              <button
                                key={conv.id}
                                onClick={() => {
                                  setGlobalSearch("");
                                  router.push(
                                    `/dashboard?section=conversations&conversationId=${conv.id}`
                                  );
                                }}
                                className="flex w-full items-center gap-2 px-4 py-2 text-right text-sm hover:bg-gray-50"
                              >
                                <MessageSquare
                                  size={16}
                                  className="text-amber-500"
                                />
                                {conv.title || "محادثة بدون عنوان"}
                              </button>
                            ))}
                          </div>
                        )}

                        {searchResults.employees.length === 0 &&
                          searchResults.bots.length === 0 &&
                          searchResults.files.length === 0 &&
                          searchResults.conversations.length === 0 && (
                            <div className="p-4 text-center text-sm text-gray-500">
                              لا توجد نتائج تطابق بحثك
                            </div>
                          )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="truncate text-sm font-bold text-white sm:hidden">
              {isAdmin ? "لوحة الإدارة" : "مساحة العمل"}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label="الإشعارات"
                className="relative rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <Bell size={20} />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border border-[#0B1F17] bg-red-500" />
              </button>

              {showNotifications && (
                <div className="absolute left-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-gray-100 bg-white text-gray-800 shadow-xl">
                  <div className="border-b border-gray-100 bg-gray-50 px-4 py-3 text-sm font-bold">
                    الإشعارات
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    <div className="flex items-start gap-3 border-b border-gray-50 p-4 transition hover:bg-gray-50">
                      <CheckCircle2
                        size={18}
                        className="mt-0.5 shrink-0 text-green-500"
                      />
                      <div>
                        <p className="text-sm font-bold text-gray-800">
                          مرحباً بك في النظام
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          تم تسجيل دخولك بنجاح كـ {isAdmin ? "مدير" : "موظف"}.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 border-b border-gray-50 p-4 transition hover:bg-gray-50">
                      <Bot
                        size={18}
                        className="mt-0.5 shrink-0 text-blue-500"
                      />
                      <div>
                        <p className="text-sm font-bold text-gray-800">
                          تحديثات النظام
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          تم تحسين سرعة ردود الذكاء الاصطناعي.
                        </p>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-start gap-3 p-4 transition hover:bg-gray-50">
                        <Users
                          size={18}
                          className="mt-0.5 shrink-0 text-amber-500"
                        />
                        <div>
                          <p className="text-sm font-bold text-gray-800">
                            طلبات انضمام
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            لديك طلبات انضمام جديدة بانتظار المراجعة.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 border-r border-white/10 pr-3 sm:pr-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C9A227] font-bold text-white">
                {userInitial}
              </div>

              <div className="hidden min-w-0 md:block">
                <p className="max-w-40 truncate text-sm font-bold text-white">
                  {displayName}
                </p>
                <p className="max-w-48 truncate text-xs text-white/50">
                  {user.email}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="flex min-h-screen items-center justify-center bg-[#F8FBF8]"
        >
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#087443]/20 border-t-[#087443]" />
            <p className="mt-4 text-sm font-bold text-[#315B43]">
              جاري تحميل لوحة التحكم...
            </p>
          </div>
        </div>
      }
    >
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
