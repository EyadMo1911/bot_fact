"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getUser, User } from "@/lib/auth";
import {
  Activity,
  ArrowRight,
  ArrowLeft,
  Bot,
  Check,
  Database,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  Users,
  X,
  Save,
  Edit3,
  Eye,
  Link2,
  Unlink,
  RotateCcw,
  Copy,
  Send,
  Power,
  PowerOff,
  Ban,
} from "lucide-react";

type Section =
  | "employees"
  | "bots"
  | "knowledge"
  | "conversations"
  | "profile"
  | "chat";

type EmployeeStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "DISABLED";

type BotStatus = "draft" | "active" | "archived";

type BotForm = {
  name: string;
  description: string;
  system_prompt: string;
  status: BotStatus;
  ai_provider: string;
  ai_model: string;
};

type Employee = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  status: EmployeeStatus;
  created_at: string;
  approved_at: string | null;
  is_active?: boolean;
  bot_count?: number;
};

type BotRecord = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  system_prompt: string;
  status: BotStatus;
  ai_provider?: string;
  ai_model?: string;
  created_at: string;
  updated_at: string;
};

type KnowledgeFile = {
  id: string;
  owner_id: string;
  file_name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  status: string;
  error_message: string | null;
  created_at: string;
};

type Conversation = {
  id: string;
  bot_id: string;
  owner_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
};

type Message = {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
};

type BotKnowledge = {
  bot_id: string;
  knowledge_file_id: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const statusLabels: Record<EmployeeStatus, string> = {
  PENDING: "قيد المراجعة",
  APPROVED: "مقبول",
  REJECTED: "مرفوض",
  DISABLED: "معطّل",
};

const sectionTitles: Record<Section, string> = {
  employees: "إدارة الموظفين",
  bots: "الوكلاء الذكيون",
  knowledge: "قاعدة المعرفة",
  conversations: "المحادثات",
  profile: "بيانات حسابي",
  chat: "تجربة البوت",
};

const emptyBot: BotForm = {
  name: "",
  description: "",
  system_prompt: "",
  status: "draft",
  ai_provider: "gemini",
  ai_model: "gemini-3.6-flash",
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "text/plain",
  "text/markdown",
  "text/csv",
];

const ALLOWED_FILE_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".txt",
  ".md",
  ".csv",
];

function isAllowedFile(file: File) {
  const extension = file.name
    .slice(file.name.lastIndexOf("."))
    .toLowerCase();

  return (
    ALLOWED_FILE_EXTENSIONS.includes(extension) &&
    (!file.type || ALLOWED_FILE_TYPES.includes(file.type))
  );
}

function getUploadContentType(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "txt" || ext === "md" || ext === "csv") {
    return `${file.type || "text/plain"}; charset=utf-8`;
  }
  return file.type || "application/octet-stream";
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatSize(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusStyle(status: string) {
  switch (status) {
    case "APPROVED":
    case "active":
    case "ready":
    case "processed":
      return "bg-green-50 text-green-700";
    case "PENDING":
    case "draft":
    case "uploaded":
    case "processing":
      return "bg-amber-50 text-amber-700";
    case "REJECTED":
    case "DISABLED":
    case "failed":
      return "bg-red-50 text-red-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

function fileStatusLabel(status: string) {
  switch (status) {
    case "uploaded":
      return "مرفوع — بانتظار الربط";
    case "processing":
      return "جاري المعالجة";
    case "processed":
      return "تمت المعالجة";
    case "ready":
      return "جاهز";
    case "failed":
      return "فشلت المعالجة";
    default:
      return status;
  }
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Bot;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-14 text-center">
      <Icon className="mx-auto text-gray-300" size={42} />
      <h3 className="mt-4 font-extrabold text-gray-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-gray-500">
        {description}
      </p>
    </div>
  );
}

function LoadingState({
  text = "جاري تحميل البيانات...",
}: {
  text?: string;
}) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl bg-white py-14 text-sm font-bold text-gray-500">
      <Loader2 className="animate-spin text-[#006C35]" size={22} />
      {text}
    </div>
  );
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const supabase = useMemo(() => createClient(), []);

  const sectionParam = searchParams.get("section");
  const globalSearchTerm = (searchParams.get("q") || "").trim().toLowerCase();
  const searchId = searchParams.get("search");
  const conversationId = searchParams.get("conversationId");

  const activeSection: Section | null =
    sectionParam === "employees" ||
    sectionParam === "bots" ||
    sectionParam === "knowledge" ||
    sectionParam === "conversations" ||
    sectionParam === "profile" ||
    sectionParam === "chat"
      ? sectionParam
      : null;

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] =
    useState<"ALL" | EmployeeStatus>("PENDING");
  const [selectedEmployee, setSelectedEmployee] =
    useState<Employee | null>(null);
  const [employeeBots, setEmployeeBots] = useState<BotRecord[]>([]);

  const [bots, setBots] = useState<BotRecord[]>([]);
  const [botsLoading, setBotsLoading] = useState(false);
  const [editingBot, setEditingBot] = useState<BotRecord | null>(null);
  const [showBotForm, setShowBotForm] = useState(false);
  const [botForm, setBotForm] = useState<BotForm>(emptyBot);
  const [savingBot, setSavingBot] = useState(false);

  const [botFormFile, setBotFormFile] = useState<File | null>(null);

  const [files, setFiles] = useState<KnowledgeFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [linkBotId, setLinkBotId] = useState("");

  const [botLinks, setBotLinks] = useState<BotKnowledge[]>([]);
  const [linkingFileId, setLinkingFileId] = useState<string | null>(null);

  const processingFilesRef = useRef<Set<string>>(new Set());
  const [processingFiles, setProcessingFiles] = useState<Set<string>>(
    new Set()
  );

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [search, setSearch] = useState("");

  const [chatBot, setChatBot] = useState<BotRecord | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const [chatConversationId, setChatConversationId] = useState<string | null>(
    null
  );
  const [copiedBotId, setCopiedBotId] = useState<string | null>(null);

  const chatScrollRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === "ADMIN";

  const notify = (message: string) => {
    setErrorMessage("");
    setNotice(message);
  };

  const showError = (message: string) => {
    setNotice("");
    setErrorMessage(message);
  };

  const clearNotices = () => {
    setNotice("");
    setErrorMessage("");
  };

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        const currentUser = await getUser();

        if (!mounted) return;

        if (!currentUser) {
          router.replace("/login");
          return;
        }

        setUser(currentUser);
      } catch (error) {
        console.error(error);

        if (mounted) router.replace("/login");
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, [router]);

  useEffect(() => {
    setNotice("");
    setErrorMessage("");
  }, [activeSection, sectionParam]);

  useEffect(() => {
    if (!user) return;
    if (!searchId && !conversationId) return;

    let cancelled = false;

    async function fetchAndOpen() {
      if (conversationId) {
        const { data, error } = await supabase
          .from("conversations")
          .select("id, bot_id, owner_id, title, created_at, updated_at")
          .eq("id", conversationId)
          .single();

        if (!cancelled && !error && data) {
          openConversation(data as Conversation);
          const params = new URLSearchParams(searchParams.toString());
          params.delete("conversationId");
          router.replace(`/dashboard?${params.toString()}`, { scroll: false });
        }
      } else if (searchId) {
        if (sectionParam === "employees") {
          const { data, error } = await supabase
            .from("profiles")
            .select(
              "id, full_name, email, phone, role, status, created_at, approved_at, is_active"
            )
            .eq("id", searchId)
            .single();

          if (!cancelled && !error && data) {
            openEmployee(data as Employee);
            const params = new URLSearchParams(searchParams.toString());
            params.delete("search");
            router.replace(`/dashboard?${params.toString()}`, { scroll: false });
          }
        } else if (sectionParam === "bots") {
          const { data, error } = await supabase
            .from("bots")
            .select(
              "id, owner_id, name, description, system_prompt, status, ai_provider, ai_model, created_at, updated_at"
            )
            .eq("id", searchId)
            .single();

          if (!cancelled && !error && data) {
            const bot = data as BotRecord;
            if (bot.status === "active") {
              openChatForBot(bot);
            } else {
              startEditBot(bot);
            }
            const params = new URLSearchParams(searchParams.toString());
            params.delete("search");
            router.replace(`/dashboard?${params.toString()}`, { scroll: false });
          }
        }
      }
    }

    fetchAndOpen();

    return () => {
      cancelled = true;
    };
  }, [user, searchId, conversationId, sectionParam, supabase, router, searchParams]);

  function openSection(section: Section) {
    clearNotices();
    setSearch("");
    setSelectedEmployee(null);
    setSelectedConversation(null);
    const params = new URLSearchParams();
    params.set("section", section);
    if (globalSearchTerm) params.set("q", globalSearchTerm);
    router.push(`/dashboard?${params.toString()}`);
  }

  function goHome() {
    clearNotices();
    setSelectedEmployee(null);
    setSelectedConversation(null);
    const params = new URLSearchParams();
    if (globalSearchTerm) params.set("q", globalSearchTerm);
    router.push(`/dashboard${globalSearchTerm ? `?${params.toString()}` : ""}`);
  }

  const loadBots = useCallback(async () => {
    if (!user) return;
    setBotsLoading(true);
    const query = supabase
      .from("bots")
      .select(
        "id, owner_id, name, description, system_prompt, status, ai_provider, ai_model, created_at, updated_at"
      )
      .order("created_at", { ascending: false });
    const { data, error } = isAdmin
      ? await query
      : await query.eq("owner_id", user.id);
    if (error) {
      console.error("Load bots:", error);
      showError("تعذر تحميل البوتات. راجع صلاحيات قاعدة البيانات.");
      setBotsLoading(false);
      return;
    }
    setBots((data ?? []) as BotRecord[]);
    setBotsLoading(false);
  }, [user, isAdmin, supabase]);

  const loadEmployees = useCallback(async () => {
    if (!isAdmin) return;
    setEmployeesLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, email, phone, role, status, created_at, approved_at, is_active"
      )
      .eq("role", "EMPLOYEE")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Load employees:", error);
      showError("تعذر تحميل بيانات الموظفين.");
      setEmployeesLoading(false);
      return;
    }

    const employeeRows = (data ?? []) as Employee[];
    const { data: botRows, error: botError } = await supabase
      .from("bots")
      .select("id, owner_id");

    if (botError) {
      console.error("Load employee bot counts:", botError);
      showError("تم تحميل الموظفين، لكن تعذر تحميل أعداد البوتات.");
      setEmployees(
        employeeRows.map((employee) => ({ ...employee, bot_count: 0 }))
      );
      setEmployeesLoading(false);
      return;
    }

    const counts = new Map<string, number>();
    (botRows ?? []).forEach((bot: { id: string; owner_id: string }) => {
      counts.set(bot.owner_id, (counts.get(bot.owner_id) ?? 0) + 1);
    });

    setEmployees(
      employeeRows.map((employee) => ({
        ...employee,
        bot_count: counts.get(employee.id) ?? 0,
      }))
    );
    setEmployeesLoading(false);
  }, [isAdmin, supabase]);

  async function openEmployee(employee: Employee) {
    setSelectedEmployee(employee);
    setEmployeeBots([]);
    clearNotices();

    const { data, error } = await supabase
      .from("bots")
      .select(
        "id, owner_id, name, description, system_prompt, status, ai_provider, ai_model, created_at, updated_at"
      )
      .eq("owner_id", employee.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Employee bots:", error);
      showError("تعذر تحميل بوتات الموظف.");
      return;
    }
    setEmployeeBots((data ?? []) as BotRecord[]);
  }

  async function handleEmployeeAction(
    employeeId: string,
    action: "approve" | "reject"
  ) {
    setProcessingId(employeeId);
    clearNotices();
    const functionName =
      action === "approve" ? "approve_employee" : "reject_employee";
    const { error } = await supabase.rpc(functionName, {
      employee_id: employeeId,
    });
    if (error) {
      console.error(error);
      showError("تعذر تنفيذ العملية. تأكد من صلاحيات الأدمن.");
      setProcessingId(null);
      return;
    }
    notify(
      action === "approve"
        ? "تمت الموافقة على الموظف."
        : "تم رفض طلب الموظف."
    );
    await loadEmployees();
    setProcessingId(null);
  }

  async function toggleEmployeeActive(employee: Employee) {
    const newState = !employee.is_active;
    const confirmed = window.confirm(
      newState
        ? `هل تريد تفعيل حساب "${employee.full_name}"؟`
        : `هل تريد تعطيل حساب "${employee.full_name}"؟ الموظف لن يتمكن من استخدام المنصة.`
    );
    if (!confirmed) return;

    setProcessingId(employee.id);
    clearNotices();

    try {
      const { error } = await supabase.rpc("toggle_employee_active", {
        p_employee_id: employee.id,
        p_is_active: newState,
      });

      if (error) throw error;

      notify(newState ? "تم تفعيل حساب الموظف." : "تم تعطيل حساب الموظف.");
      await loadEmployees();
    } catch (error) {
      console.error("Toggle employee:", error);
      showError(
        error instanceof Error ? error.message : "تعذر تغيير حالة الموظف."
      );
    } finally {
      setProcessingId(null);
    }
  }
  async function deleteEmployee(employee: Employee) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف "${employee.full_name}"؟ سيتم حذف كل بوتاته وملفاته ومحادثاته. هذا الإجراء لا يمكن التراجع عنه.`
    );
    if (!confirmed) return;

    setProcessingId(employee.id);
    clearNotices();

    try {
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", employee.id);

      if (error) throw error;

      notify("تم حذف الموظف.");
      await loadEmployees();
    } catch (error) {
      console.error("Delete employee:", error);
      showError("تعذر حذف الموظف.");
    } finally {
      setProcessingId(null);
    }
  }

  const loadFiles = useCallback(async () => {
    if (!user) return;
    setFilesLoading(true);
    const query = supabase
      .from("knowledge_files")
      .select(
        "id, owner_id, file_name, storage_path, mime_type, size_bytes, status, error_message, created_at"
      )
      .order("created_at", { ascending: false });
    const { data, error } = isAdmin
      ? await query
      : await query.eq("owner_id", user.id);
    if (error) {
      console.error("Load files:", error);
      showError("تعذر تحميل ملفات المعرفة.");
      setFilesLoading(false);
      return;
    }
    setFiles((data ?? []) as KnowledgeFile[]);
    const { data: links, error: linksError } = await supabase
      .from("bot_knowledge")
      .select("bot_id, knowledge_file_id");
    if (linksError) {
      console.error("Load file links:", linksError);
    } else {
      setBotLinks((links ?? []) as BotKnowledge[]);
    }
    setFilesLoading(false);
  }, [user, isAdmin, supabase]);

  const processKnowledgeFile = useCallback(
    async (
      botId: string,
      knowledgeFileId: string,
      options?: { silent?: boolean }
    ): Promise<boolean> => {
      if (!botId || !knowledgeFileId) {
        if (!options?.silent) {
          showError("معرّف البوت أو الملف غير صالح.");
        }
        return false;
      }
      if (processingFilesRef.current.has(knowledgeFileId)) {
        if (!options?.silent) {
          showError("هذا الملف قيد المعالجة بالفعل.");
        }
        return false;
      }
      processingFilesRef.current.add(knowledgeFileId);
      setProcessingFiles(new Set(processingFilesRef.current));

      try {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === knowledgeFileId
              ? { ...f, status: "processing", error_message: null }
              : f
          )
        );
        const response = await fetch("/api/knowledge/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ botId, knowledgeFileId }),
        });
        let payload: any = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        if (!response.ok || !payload?.success) {
          const message =
            (payload && (payload.error || payload.message)) ||
            `فشلت معالجة الملف (HTTP ${response.status}).`;
          if (!options?.silent) showError(message);
          setFiles((prev) =>
            prev.map((f) =>
              f.id === knowledgeFileId && f.status === "processing"
                ? {
                    ...f,
                    status: "failed",
                    error_message: String(message).slice(0, 1000),
                  }
                : f
            )
          );
          return false;
        }
        if (!options?.silent) {
          const chunks = payload?.chunksCount;
          notify(
            typeof chunks === "number"
              ? `تمت معالجة الملف بنجاح (${chunks} مقطع).`
              : "تمت معالجة الملف بنجاح."
          );
        }
        setFiles((prev) =>
          prev.map((f) =>
            f.id === knowledgeFileId
              ? { ...f, status: "ready", error_message: null }
              : f
          )
        );
        return true;
      } catch (error) {
        console.error("processKnowledgeFile unexpected error:", error);
        const message =
          error instanceof Error
            ? error.message
            : "حدث خطأ غير متوقع أثناء المعالجة.";
        if (!options?.silent) showError(message);
        setFiles((prev) =>
          prev.map((f) =>
            f.id === knowledgeFileId && f.status === "processing"
              ? {
                  ...f,
                  status: "failed",
                  error_message: message.slice(0, 1000),
                }
              : f
          )
        );
        return false;
      } finally {
        processingFilesRef.current.delete(knowledgeFileId);
        setProcessingFiles(new Set(processingFilesRef.current));
      }
    },
    []
  );

  function startCreateBot() {
    setEditingBot(null);
    setBotForm({ ...emptyBot });
    setBotFormFile(null);
    setShowBotForm(true);
    clearNotices();
  }

  function startEditBot(bot: BotRecord) {
    setEditingBot(bot);
    setBotForm({
      name: bot.name,
      description: bot.description ?? "",
      system_prompt: bot.system_prompt ?? "",
      status: bot.status,
      ai_provider: (bot.ai_provider as string) || "gemini",
      ai_model: (bot.ai_model as string) || "gemini-3.6-flash",
    });
    setBotFormFile(null);
    setShowBotForm(true);
    clearNotices();
  }

  function cancelBotForm() {
    setShowBotForm(false);
    setEditingBot(null);
    setBotForm({ ...emptyBot });
    setBotFormFile(null);
  }

  async function saveBot() {
    if (!user) return;
    if (!botForm.name.trim()) {
      showError("اكتب اسم البوت أولاً.");
      return;
    }
    if (!botForm.system_prompt.trim()) {
      showError("اكتب تعليمات البوت (System Prompt) أولاً.");
      return;
    }
    if (botFormFile) {
      if (!isAllowedFile(botFormFile)) {
        showError("نوع الملف غير مسموح. اختر PDF أو Word أو TXT أو MD أو CSV.");
        return;
      }
      if (botFormFile.size > MAX_FILE_SIZE) {
        showError("حجم الملف أكبر من الحد المسموح (20 MB).");
        return;
      }
    }
    setSavingBot(true);
    clearNotices();

    let createdBotId: string | null = null;
    let uploadedStoragePath: string | null = null;
    let createdKnowledgeFileId: string | null = null;

    try {
      if (editingBot) {
        const updateQuery = supabase
          .from("bots")
          .update({
            name: botForm.name.trim(),
            description: botForm.description.trim() || null,
            system_prompt: botForm.system_prompt.trim(),
            status: botForm.status,
            ai_provider: botForm.ai_provider,
            ai_model: botForm.ai_model,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingBot.id);
        const { error } = isAdmin
          ? await updateQuery
          : await updateQuery.eq("owner_id", user.id);
        if (error) {
          console.error("Update bot:", error);
          showError("تعذر تعديل البوت.");
          return;
        }
        notify("تم تحديث البوت بنجاح.");
      } else {
        const { data: newBot, error: botError } = await supabase
          .from("bots")
          .insert({
            owner_id: user.id,
            name: botForm.name.trim(),
            description: botForm.description.trim() || null,
            system_prompt: botForm.system_prompt.trim(),
            status: botForm.status,
            ai_provider: botForm.ai_provider,
            ai_model: botForm.ai_model,
          })
          .select(
            "id, owner_id, name, description, system_prompt, status, ai_provider, ai_model, created_at, updated_at"
          )
          .single();
        if (botError || !newBot) {
          console.error("Create bot:", botError);
          showError("تعذر إنشاء البوت. تأكد أن حسابك معتمد.");
          return;
        }
        createdBotId = newBot.id;

        if (botFormFile) {
          const safeName = botFormFile.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
          );
          const storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;
          const { error: uploadError } = await supabase.storage
            .from("knowledge-files")
            .upload(storagePath, botFormFile, {
              contentType: getUploadContentType(botFormFile),
              upsert: false,
            });
          if (uploadError) {
            console.error("Bot file upload:", uploadError);
            await supabase
              .from("bots")
              .delete()
              .eq("id", createdBotId)
              .eq("owner_id", user.id);
            createdBotId = null;
            showError(
              "تم إنشاء البوت، لكن فشل رفع الملف. تأكد من صلاحيات التخزين."
            );
            return;
          }
          uploadedStoragePath = storagePath;

          const { data: knowledgeFile, error: fileError } = await supabase
            .from("knowledge_files")
            .insert({
              owner_id: user.id,
              file_name: botFormFile.name,
              storage_path: storagePath,
              mime_type: botFormFile.type || null,
              size_bytes: botFormFile.size,
              status: "uploaded",
            })
            .select("id")
            .single();

          if (fileError || !knowledgeFile) {
            console.error("Knowledge file insert:", fileError);
            await supabase.storage
              .from("knowledge-files")
              .remove([storagePath]);
            await supabase
              .from("bots")
              .delete()
              .eq("id", createdBotId)
              .eq("owner_id", user.id);
            uploadedStoragePath = null;
            createdBotId = null;
            showError(
              "تم رفع الملف، لكن تعذر تسجيله في قاعدة البيانات. تم تنظيف الملفات المؤقتة."
            );
            return;
          }
          createdKnowledgeFileId = knowledgeFile.id;

          const { error: linkError } = await supabase
            .from("bot_knowledge")
            .insert({
              bot_id: createdBotId,
              knowledge_file_id: knowledgeFile.id,
            });

          if (linkError) {
            console.error("Bot knowledge link:", linkError);
            await supabase
              .from("knowledge_files")
              .delete()
              .eq("id", knowledgeFile.id)
              .eq("owner_id", user.id);
            await supabase.storage
              .from("knowledge-files")
              .remove([storagePath]);
            await supabase
              .from("bots")
              .delete()
              .eq("id", createdBotId)
              .eq("owner_id", user.id);
            createdKnowledgeFileId = null;
            uploadedStoragePath = null;
            createdBotId = null;
            showError(
              "تم إنشاء البوت ورفع الملف، لكن تعذر ربط الملف بالبوت. تم تنظيف العمليات السابقة."
            );
            return;
          }
          notify(
            "تم إنشاء البوت ورفع الملف وربطه. جاري معالجة الملف لاستخراج المعرفة..."
          );
        } else {
          notify("تم إنشاء البوت بنجاح.");
        }
      }

      setShowBotForm(false);
      setEditingBot(null);
      setBotForm({ ...emptyBot });
      setBotFormFile(null);

      await loadBots();

      if (createdBotId && createdKnowledgeFileId) {
        try {
          await processKnowledgeFile(createdBotId, createdKnowledgeFileId);
        } catch (procErr) {
          console.error("Post-save processing error:", procErr);
        }
      }

      if (botFormFile || createdKnowledgeFileId) {
        await loadFiles();
      }
    } catch (error) {
      console.error("Save bot unexpected error:", error);
      if (createdKnowledgeFileId) {
        console.warn(
          "Knowledge file & link exist; keeping data for retry. fileId=",
          createdKnowledgeFileId
        );
        notify(
          "تم الحفظ والربط، لكن حدث خطأ غير متوقع أثناء المعالجة. يمكنك إعادة المعالجة من قسم المعرفة."
        );
      } else {
        if (uploadedStoragePath) {
          await supabase.storage
            .from("knowledge-files")
            .remove([uploadedStoragePath]);
        }
        if (createdBotId) {
          await supabase
            .from("bots")
            .delete()
            .eq("id", createdBotId)
            .eq("owner_id", user.id);
        }
        showError(
          "حدث خطأ غير متوقع أثناء حفظ البوت أو ملف المعرفة. تم تنظيف العمليات المؤقتة."
        );
      }
    } finally {
      setSavingBot(false);
    }
  }

  async function deleteBot(bot: BotRecord) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف البوت "${bot.name}"؟ سيتم حذف المحادثات والارتباطات التابعة له.`
    );
    if (!confirmed) return;

    setProcessingId(bot.id);
    clearNotices();

    const deleteQuery = supabase
      .from("bots")
      .delete()
      .eq("id", bot.id);
    const { error } = isAdmin
      ? await deleteQuery
      : await deleteQuery.eq("owner_id", user?.id);

    if (error) {
      console.error("Delete bot:", error);
      showError("تعذر حذف البوت.");
      setProcessingId(null);
      return;
    }
    notify("تم حذف البوت.");
    await loadBots();
    setProcessingId(null);
  }

  async function toggleBotStatus(bot: BotRecord) {
    const newStatus = bot.status === "active" ? "archived" : "active";
    const confirmed = window.confirm(
      newStatus === "active"
        ? `هل تريد تفعيل البوت "${bot.name}"؟`
        : `هل تريد تعطيل البوت "${bot.name}"؟ لن يعمل في الشات الخارجي.`
    );
    if (!confirmed) return;

    setProcessingId(bot.id);
    clearNotices();

    const { error } = await supabase
      .from("bots")
      .update({ status: newStatus })
      .eq("id", bot.id);

    if (error) {
      console.error("Toggle bot status:", error);
      showError("تعذر تغيير حالة البوت.");
      setProcessingId(null);
      return;
    }

    notify(
      newStatus === "active"
        ? "تم تفعيل البوت."
        : "تم تعطيل البوت."
    );
    await loadBots();
    setProcessingId(null);
  }

  async function uploadKnowledgeFile() {
    if (!user || !selectedFile) {
      showError("اختر ملفاً أولاً.");
      return;
    }
    if (!isAllowedFile(selectedFile)) {
      showError("نوع الملف غير مسموح به.");
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      showError("حجم الملف أكبر من الحد المسموح (20 MB).");
      return;
    }

    setUploading(true);
    clearNotices();

    const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("knowledge-files")
      .upload(storagePath, selectedFile, {
        contentType: getUploadContentType(selectedFile),
        upsert: false,
      });

    if (uploadError) {
      console.error("Storage upload:", uploadError);
      showError("فشل رفع الملف إلى التخزين.");
      setUploading(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("knowledge_files")
      .insert({
        owner_id: user.id,
        file_name: selectedFile.name,
        storage_path: storagePath,
        mime_type: selectedFile.type || null,
        size_bytes: selectedFile.size,
        status: "uploaded",
      });

    if (insertError) {
      console.error("File database insert:", insertError);
      await supabase.storage
        .from("knowledge-files")
        .remove([storagePath]);
      showError("تم رفع الملف لكن تعذر تسجيله في قاعدة البيانات.");
      setUploading(false);
      return;
    }

    setSelectedFile(null);
    notify("تم رفع الملف. اربطه ببوت لبدء المعالجة.");
    await loadFiles();
    setUploading(false);
  }

  async function deleteKnowledgeFile(file: KnowledgeFile) {
    const confirmed = window.confirm(
      `هل تريد حذف الملف "${file.file_name}"؟`
    );
    if (!confirmed) return;

    setProcessingId(file.id);
    clearNotices();

    const deleteQuery = supabase
      .from("knowledge_files")
      .delete()
      .eq("id", file.id);
    const { error: deleteRowError } = isAdmin
      ? await deleteQuery
      : await deleteQuery.eq("owner_id", user?.id);

    if (deleteRowError) {
      console.error("Delete file row:", deleteRowError);
      showError("تعذر حذف سجل الملف.");
      setProcessingId(null);
      return;
    }

    const { error: storageError } = await supabase.storage
      .from("knowledge-files")
      .remove([file.storage_path]);

    if (storageError) {
      console.error("Delete storage file:", storageError);
      showError("تم حذف سجل الملف، لكن تعذر حذف الملف من التخزين.");
    } else {
      notify("تم حذف الملف.");
    }

    await loadFiles();
    setProcessingId(null);
  }

  async function linkFileToBot(file: KnowledgeFile) {
    if (!linkBotId) {
      showError("اختر البوت الذي تريد ربط الملف به.");
      return;
    }

    const targetBotId = linkBotId;
    const targetBot = bots.find((b) => b.id === targetBotId);
    const botName = targetBot?.name || "البوت";

    setLinkingFileId(file.id);
    clearNotices();
    notify(`جاري ربط الملف بـ ${botName}...`);

    let linkSucceeded = false;
    const { error } = await supabase.from("bot_knowledge").insert({
      bot_id: targetBotId,
      knowledge_file_id: file.id,
    });

    if (error) {
      if (error.code === "23505") {
        linkSucceeded = true;
      } else {
        console.error("Link file:", error);
        showError("تعذر ربط الملف بالبوت. تأكد من ملكية البوت والملف.");
        setLinkingFileId(null);
        return;
      }
    } else {
      linkSucceeded = true;
    }

    if (!linkSucceeded) {
      setLinkingFileId(null);
      return;
    }

    await loadFiles();
    setLinkingFileId(null);
    notify(`تم ربط الملف بـ ${botName} بنجاح. جاري معالجة الملف...`);

    await new Promise((resolve) => setTimeout(resolve, 800));
    await processKnowledgeFile(targetBotId, file.id);
  }

  async function unlinkFile(botId: string, fileId: string) {
    const { error } = await supabase
      .from("bot_knowledge")
      .delete()
      .eq("bot_id", botId)
      .eq("knowledge_file_id", fileId);

    if (error) {
      console.error("Unlink file:", error);
      showError("تعذر إلغاء ربط الملف.");
      return;
    }
    notify("تم إلغاء ربط الملف.");
    await loadFiles();
  }

  async function reprocessKnowledgeFile(file: KnowledgeFile) {
    if (!["failed", "uploaded"].includes(file.status)) {
      showError("هذا الملف لا يحتاج إلى إعادة معالجة.");
      return;
    }
    const links = botLinks.filter(
      (link) => link.knowledge_file_id === file.id
    );
    if (links.length === 0) {
      showError(
        "لا يمكن إعادة المعالجة: الملف غير مرتبط بأي بوت. اربطه أولًا."
      );
      return;
    }
    const targetBotId = links[0].bot_id;
    clearNotices();
    await processKnowledgeFile(targetBotId, file.id);
  }

  async function openKnowledgeFile(file: KnowledgeFile) {
    clearNotices();
    router.push(`/dashboard/file?id=${file.id}`);
  }

  const loadConversations = useCallback(async () => {
    if (!user) return;
    setConversationsLoading(true);
    const query = supabase
      .from("conversations")
      .select(
        "id, bot_id, owner_id, title, created_at, updated_at"
      )
      .order("updated_at", { ascending: false });
    const { data, error } = isAdmin
      ? await query
      : await query.eq("owner_id", user.id);
    if (error) {
      console.error("Load conversations:", error);
      showError("تعذر تحميل المحادثات.");
      setConversationsLoading(false);
      return;
    }
    setConversations((data ?? []) as Conversation[]);
    setConversationsLoading(false);
  }, [user, isAdmin, supabase]);

  async function openConversation(conversation: Conversation) {
    setSelectedConversation(conversation);
    setMessages([]);
    setMessagesLoading(true);
    clearNotices();

    const { data, error } = await supabase
      .from("messages")
      .select("id, conversation_id, role, content, created_at")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Load messages:", error);
      showError("تعذر تحميل رسائل المحادثة.");
      setMessagesLoading(false);
      return;
    }
    setMessages((data ?? []) as Message[]);
    setMessagesLoading(false);
  }

  useEffect(() => {
    if (!user || !activeSection) return;
    if (activeSection === "employees" && isAdmin) {
      loadEmployees();
    }
    if (activeSection === "bots") {
      loadBots();
    }
    if (activeSection === "knowledge") {
      loadBots();
      loadFiles();
    }
    if (activeSection === "conversations") {
      loadBots();
      loadConversations();
    }
  }, [
    user,
    activeSection,
    isAdmin,
    loadEmployees,
    loadBots,
    loadFiles,
    loadConversations,
  ]);

  useEffect(() => {
    if (activeSection !== "chat") return;
    if (chatBot) return;
    if (!user) return;

    const botIdParam = searchParams.get("botId");
    if (!botIdParam) return;

    const found = bots.find((b) => b.id === botIdParam);
    if (found) {
      setChatBot(found);
      return;
    }

    let cancelled = false;

    async function loadBotForChat() {
      const { data, error } = await supabase
        .from("bots")
        .select(
          "id, owner_id, name, description, system_prompt, status, ai_provider, ai_model, created_at, updated_at"
        )
        .eq("id", botIdParam)
        .single();

      if (cancelled) return;
      if (!error && data) {
        setChatBot(data as BotRecord);
      }
    }
    loadBotForChat();
    return () => {
      cancelled = true;
    };
  }, [activeSection, chatBot, user, searchParams, bots, supabase]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [chatMessages, chatSending]);

  const employeeCounts = useMemo(() => {
    return {
      total: employees.length,
      pending: employees.filter((item) => item.status === "PENDING").length,
      approved: employees.filter((item) => item.status === "APPROVED").length,
      rejected: employees.filter((item) => item.status === "REJECTED").length,
      disabled: employees.filter((item) => item.status === "DISABLED").length,
    };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const term = employeeSearch.trim().toLowerCase();

    return employees.filter((employee) => {
      const matchesFilter =
        employeeFilter === "ALL" || employee.status === employeeFilter;
      const matchesLocalSearch =
        !term ||
        employee.full_name.toLowerCase().includes(term) ||
        employee.email.toLowerCase().includes(term) ||
        (employee.phone ?? "").toLowerCase().includes(term);
      const matchesGlobalSearch =
        !globalSearchTerm ||
        employee.full_name.toLowerCase().includes(globalSearchTerm) ||
        employee.email.toLowerCase().includes(globalSearchTerm) ||
        (employee.phone ?? "").toLowerCase().includes(globalSearchTerm);
      return matchesFilter && matchesLocalSearch && matchesGlobalSearch;
    });
  }, [employees, employeeFilter, employeeSearch, globalSearchTerm]);

  const filteredBots = useMemo(() => {
    return bots.filter((bot) => {
      if (!globalSearchTerm) return true;
      return (
        bot.name.toLowerCase().includes(globalSearchTerm) ||
        (bot.description ?? "").toLowerCase().includes(globalSearchTerm)
      );
    });
  }, [bots, globalSearchTerm]);

  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      if (!globalSearchTerm) return true;
      return file.file_name.toLowerCase().includes(globalSearchTerm);
    });
  }, [files, globalSearchTerm]);

  const totalBotCount = bots.length;
  const activeBotCount = bots.filter((bot) => bot.status === "active").length;

  const cards = isAdmin
    ? [
        {
          id: "employees" as Section,
          title: "الموظفون",
          description: "إدارة الحسابات وطلبات التسجيل",
          icon: Users,
          value: employeesLoading ? "..." : String(employeeCounts.total),
          color: "bg-blue-50 text-blue-600",
        },
        {
          id: "bots" as Section,
          title: "كل البوتات",
          description: "عرض وإدارة بوتات النظام",
          icon: Bot,
          value: String(bots.length),
          color: "bg-green-50 text-[#006C35]",
        },
        {
          id: "knowledge" as Section,
          title: "ملفات المعرفة",
          description: "مستندات الموظفين ومصادر البيانات",
          icon: Database,
          value: String(files.length),
          color: "bg-purple-50 text-purple-600",
        },
        {
          id: "conversations" as Section,
          title: "المحادثات",
          description: "مراجعة المحادثات والرسائل",
          icon: MessageSquare,
          value: String(conversations.length),
          color: "bg-amber-50 text-amber-600",
        },
      ]
    : [
        {
          id: "bots" as Section,
          title: "بوتاتي",
          description: "إنشاء وإدارة بوتاتك",
          icon: Bot,
          value: String(bots.length),
          color: "bg-green-50 text-[#006C35]",
        },
        {
          id: "knowledge" as Section,
          title: "قاعدة المعرفة",
          description: "ملفاتك ومصادر معلوماتك",
          icon: Database,
          value: String(files.length),
          color: "bg-purple-50 text-purple-600",
        },
        {
          id: "conversations" as Section,
          title: "المحادثات",
          description: "سجل محادثات بوتاتك",
          icon: MessageSquare,
          value: String(conversations.length),
          color: "bg-amber-50 text-amber-600",
        },
        {
          id: "profile" as Section,
          title: "حسابي",
          description: "بيانات حسابك",
          icon: UserRound,
          value: "✓",
          color: "bg-blue-50 text-blue-600",
        },
      ];

  function openChatForBot(bot: BotRecord) {
    clearNotices();
    setChatBot(bot);
    setChatMessages([]);
    setChatInput("");
    setChatConversationId(null);
    router.push(`/dashboard?section=chat&botId=${bot.id}`);
  }

  async function sendChatMessage() {
    const text = chatInput.trim();
    if (!text || chatSending || !chatBot) return;

    setChatSending(true);
    clearNotices();

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    setChatMessages((prev) => [...prev, userMessage]);
    setChatInput("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botId: chatBot.id,
          message: text,
          conversationId: chatConversationId,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || "فشل إرسال الرسالة");
      }
      if (payload.conversationId) {
        setChatConversationId(payload.conversationId);
      }
      const assistantMessage: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: payload.answer,
      };
      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "حدث خطأ غير متوقع";
      showError(msg);
    } finally {
      setChatSending(false);
    }
  }

  async function copyEmbedLink(bot: BotRecord) {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || "";
    const link = `${origin}/embed/${bot.id}`;

    try {
      await navigator.clipboard.writeText(link);
      setCopiedBotId(bot.id);
      setTimeout(() => setCopiedBotId(null), 2000);
      notify("تم نسخ لينك المشاركة.");
    } catch {
      showError("تعذر نسخ اللينك. انسخه يدويًا: " + link);
    }
  }

  if (isLoading || !user) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#F7FAF7]"
      >
        <LoadingState text="جاري تحميل مساحة العمل..." />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#F7FAF7]">
      <div className="mx-auto max-w-7xl p-5 md:p-8">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {activeSection && (
              <button
                onClick={goHome}
                className="mb-4 flex items-center gap-2 text-sm font-bold text-[#006C35] hover:text-[#004D26]"
              >
                <ArrowRight size={17} />
                العودة إلى الرئيسية
              </button>
            )}

            <h1 className="text-2xl font-extrabold text-[#0B1F17]">
              {activeSection
                ? sectionTitles[activeSection]
                : `مرحباً، ${user.name} 👋`}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              {isAdmin
                ? "لوحة إدارة النظام ومتابعة الموظفين والبوتات."
                : "مساحة العمل الخاصة بك لإدارة بوتاتك وملفاتك."}
            </p>
          </div>

          <button
            onClick={() => {
              if (activeSection === "employees") loadEmployees();
              if (activeSection === "bots") loadBots();
              if (activeSection === "knowledge") {
                loadBots();
                loadFiles();
              }
              if (activeSection === "conversations") {
                loadBots();
                loadConversations();
              }
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={17} />
            تحديث البيانات
          </button>
        </header>

        {globalSearchTerm && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-blue-800">
            <p>نتائج البحث عن: "{globalSearchTerm}"</p>
            <button
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.delete("q");
                router.replace(`/dashboard?${params.toString()}`);
              }}
              className="flex items-center gap-1 rounded-lg bg-blue-200/50 px-3 py-1 text-xs text-blue-800 hover:bg-blue-200"
            >
              <X size={14} />
              مسح البحث
            </button>
          </div>
        )}

        {(notice || errorMessage) && (
          <div
            className={`mb-6 flex items-start justify-between gap-3 rounded-xl border p-4 text-sm font-bold ${
              errorMessage
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-green-200 bg-green-50 text-green-700"
            }`}
          >
            <p>{errorMessage || notice}</p>
            <button onClick={clearNotices} aria-label="إغلاق">
              <X size={18} />
            </button>
          </div>
        )}

        {!activeSection && (
          <>
            <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => {
                const Icon = card.icon;

                return (
                  <button
                    key={card.id}
                    onClick={() => openSection(card.id)}
                    className="group rounded-2xl border border-gray-100 bg-white p-6 text-right shadow-sm transition hover:-translate-y-1 hover:border-[#006C35]/30 hover:shadow-lg"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}
                      >
                        <Icon size={24} />
                      </div>
                      <ArrowRight
                        size={19}
                        className="text-gray-300 group-hover:text-[#006C35]"
                      />
                    </div>

                    <h2 className="text-lg font-extrabold text-gray-800">
                      {card.title}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {card.description}
                    </p>

                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <div className="text-3xl font-extrabold text-gray-800">
                        {card.value}
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        بيانات فعلية من قاعدة البيانات
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {!isAdmin && (
              <div className="mb-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-gray-100 bg-white p-5">
                  <p className="text-sm text-gray-500">البوتات النشطة</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#006C35]">
                    {activeBotCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-white p-5">
                  <p className="text-sm text-gray-500">إجمالي بوتاتك</p>
                  <p className="mt-2 text-3xl font-extrabold text-gray-800">
                    {totalBotCount}
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-3">
                <Activity className="text-[#006C35]" size={22} />
                <h2 className="text-lg font-bold text-gray-800">
                  مساحة العمل
                </h2>
              </div>
              <p className="text-sm leading-7 text-gray-500">
                {isAdmin
                  ? "يمكنك مراجعة الموظفين وبوتاتهم وملفاتهم ومحادثاتهم من الأقسام المختلفة."
                  : "يمكنك إنشاء بوت جديد، وإضافة ملفات المعرفة، وربط الملفات بالبوتات من مساحة العمل الخاصة بك."}
              </p>
            </div>
          </>
        )}

        {activeSection === "employees" && (
          !isAdmin ? (
            <EmptyState
              icon={ShieldCheck}
              title="ليس لديك صلاحية الوصول"
              description="قسم إدارة الموظفين متاح للأدمن فقط."
            />
          ) : selectedEmployee ? (
            <div className="space-y-6">
              <button
                onClick={() => setSelectedEmployee(null)}
                className="flex items-center gap-2 text-sm font-bold text-[#006C35]"
              >
                <ArrowRight size={17} />
                العودة إلى الموظفين
              </button>

              <div className="rounded-2xl border border-gray-100 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-gray-800">
                      {selectedEmployee.full_name}
                    </h2>
                    <p className="mt-2 text-sm text-gray-500">
                      {selectedEmployee.email}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-2 text-xs font-bold ${statusStyle(
                      selectedEmployee.status
                    )}`}
                  >
                    {statusLabels[selectedEmployee.status]}
                  </span>
                </div>

                <div className="mt-6 grid gap-5 border-t border-gray-100 pt-5 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-400">الهاتف</p>
                    <p className="mt-1 font-bold text-gray-800">
                      {selectedEmployee.phone || "غير مسجل"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">تاريخ التسجيل</p>
                    <p className="mt-1 font-bold text-gray-800">
                      {formatDate(selectedEmployee.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">عدد البوتات</p>
                    <p className="mt-1 font-bold text-[#006C35]">
                      {employeeBots.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6">
                <h3 className="mb-5 text-lg font-extrabold text-gray-800">
                  بوتات الموظف
                </h3>

                {employeeBots.length === 0 ? (
                  <EmptyState
                    icon={Bot}
                    title="لا توجد بوتات"
                    description="هذا الموظف لم ينشئ أي بوت حتى الآن."
                  />
                ) : (
                  <div className="space-y-4">
                    {employeeBots.map((bot) => (
                      <div
                        key={bot.id}
                        className="rounded-xl border border-gray-100 p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h4 className="font-extrabold text-gray-800">
                            {bot.name}
                          </h4>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                              bot.status
                            )}`}
                          >
                            {bot.status}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-gray-500">
                          {bot.description || "لا يوجد وصف"}
                        </p>

                        <div className="mt-4">
                          <p className="text-xs font-bold text-gray-400">
                            System Prompt
                          </p>
                          <pre className="mt-2 max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-sm leading-7 text-gray-700">
                            {bot.system_prompt || "لا يوجد Prompt"}
                          </pre>
                        </div>

                        <p className="mt-3 text-xs text-gray-400">
                          تاريخ الإنشاء: {formatDate(bot.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  ["إجمالي الموظفين", employeeCounts.total],
                  ["قيد المراجعة", employeeCounts.pending],
                  ["مقبولون", employeeCounts.approved],
                  ["مرفوضون", employeeCounts.rejected],
                ].map(([label, value]) => (
                  <div
                    key={String(label)}
                    className="rounded-2xl border border-gray-100 bg-white p-5"
                  >
                    <p className="text-sm text-gray-500">{label}</p>
                    <p className="mt-2 text-3xl font-extrabold text-gray-800">
                      {employeesLoading ? "..." : value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 md:p-6">
                <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold text-gray-800">
                      حسابات الموظفين
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      افتح أي موظف لمراجعة بوتاته.
                    </p>
                  </div>

                  <div className="relative w-full lg:max-w-sm">
                    <Search
                      size={18}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      value={employeeSearch}
                      onChange={(e) => setEmployeeSearch(e.target.value)}
                      placeholder="ابحث بالاسم أو البريد أو الهاتف"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-4 pr-10 text-sm outline-none focus:border-[#006C35]"
                    />
                  </div>
                </div>

                <div className="mb-5 flex flex-wrap gap-2">
                  {(
                    [
                      ["PENDING", "طلبات جديدة"],
                      ["APPROVED", "المقبولون"],
                      ["REJECTED", "المرفوضون"],
                      ["DISABLED", "المعطّلون"],
                      ["ALL", "الكل"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      onClick={() => setEmployeeFilter(value)}
                      className={`rounded-xl px-4 py-2 text-sm font-bold ${
                        employeeFilter === value
                          ? "bg-[#006C35] text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {employeesLoading ? (
                  <LoadingState text="جاري تحميل الموظفين..." />
                ) : filteredEmployees.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="لا توجد حسابات"
                    description="لا توجد حسابات مطابقة للبحث أو الفلتر الحالي."
                  />
                ) : (
                  <div className="space-y-3">
                    {filteredEmployees.map((employee) => (
                      <div
                        key={employee.id}
                        className="rounded-xl border border-gray-100 p-4"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-extrabold text-gray-800">
                                {employee.full_name}
                              </h3>
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                                  employee.status
                                )}`}
                              >
                                {statusLabels[employee.status]}
                              </span>
                              {employee.is_active === false && (
                                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                                  معطّل
                                </span>
                              )}
                            </div>

                            <p className="mt-2 break-all text-sm text-gray-500">
                              {employee.email}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
                              <span>
                                الهاتف: {employee.phone || "غير مسجل"}
                              </span>
                              <span>
                                البوتات:{" "}
                                <strong className="text-[#006C35]">
                                  {employee.bot_count ?? 0}
                                </strong>
                              </span>
                              <span>
                                التسجيل: {formatDate(employee.created_at)}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => openEmployee(employee)}
                              className="flex items-center gap-2 rounded-xl bg-[#006C35] px-4 py-3 text-sm font-bold text-white hover:bg-[#004D26]"
                            >
                              <Eye size={16} />
                              عرض الملف والبوتات
                            </button>

                            {employee.status === "PENDING" && (
                              <>
                                <button
                                  onClick={() =>
                                    handleEmployeeAction(employee.id, "approve")
                                  }
                                  disabled={processingId === employee.id}
                                  className="rounded-xl bg-green-50 px-4 py-3 text-sm font-bold text-green-700 disabled:opacity-50"
                                >
                                  <Check size={16} className="inline" />
                                  موافقة
                                </button>

                                <button
                                  onClick={() =>
                                    handleEmployeeAction(employee.id, "reject")
                                  }
                                  disabled={processingId === employee.id}
                                  className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 disabled:opacity-50"
                                >
                                  <X size={16} className="inline" />
                                  رفض
                                </button>
                              </>
                            )}

                            <button
                              onClick={() => toggleEmployeeActive(employee)}
                              disabled={processingId === employee.id}
                              className={`rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-50 ${
                                employee.is_active === false
                                  ? "bg-green-50 text-green-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {employee.is_active === false ? (
                                <>
                                  <Power size={16} className="inline" />
                                  تفعيل
                                </>
                              ) : (
                                <>
                                  <PowerOff size={16} className="inline" />
                                  تعطيل
                                </>
                              )}
                            </button>

                            <button
                              onClick={() => deleteEmployee(employee)}
                              disabled={processingId === employee.id}
                              className="rounded-xl bg-red-100 px-4 py-3 text-sm font-bold text-red-700 disabled:opacity-50"
                            >
                              <Trash2 size={16} className="inline" />
                              حذف
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {activeSection === "bots" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-gray-800">
                  {isAdmin ? "جميع بوتات النظام" : "بوتاتي"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {isAdmin
                    ? "عرض البوتات التي أنشأها الموظفون."
                    : "أنشئ بوتاتك واكتب تعليماتها وأدر إعداداتها."}
                </p>
              </div>

              {!isAdmin && (
                <button
                  onClick={startCreateBot}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#006C35] px-5 py-3 text-sm font-bold text-white hover:bg-[#004D26]"
                >
                  <Plus size={18} />
                  إنشاء بوت جديد
                </button>
              )}
            </div>

            {showBotForm && (
              <div className="rounded-2xl border border-[#006C35]/20 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-gray-800">
                    {editingBot ? "تعديل البوت" : "إنشاء بوت جديد"}
                  </h3>
                  <button
                    onClick={cancelBotForm}
                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-bold text-gray-700">
                      اسم البوت *
                    </label>
                    <input
                      value={botForm.name}
                      onChange={(e) =>
                        setBotForm({ ...botForm, name: e.target.value })
                      }
                      placeholder="مثال: بوت خدمة العملاء"
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#006C35]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-gray-700">
                      حالة البوت
                    </label>
                    <select
                      value={botForm.status}
                      onChange={(e) =>
                        setBotForm({
                          ...botForm,
                          status: e.target.value as BotStatus,
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#006C35]"
                    >
                      <option value="draft">مسودة</option>
                      <option value="active">نشط</option>
                      <option value="archived">مؤرشف</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-gray-700">
                      مزود الذكاء الاصطناعي
                    </label>
                    <select
                      value={botForm.ai_provider}
                      onChange={(e) => {
                        const provider = e.target.value;
                        setBotForm({
                          ...botForm,
                          ai_provider: provider,
                          ai_model: provider === "openai" ? "gpt-4o" : "gemini-3.6-flash",
                        });
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#006C35]"
                    >
                      <option value="gemini">Google (Gemini)</option>
                      <option value="openai">OpenAI (GPT)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-gray-700">
                      النموذج (Model)
                    </label>
                    <select
                      value={botForm.ai_model}
                      onChange={(e) =>
                        setBotForm({ ...botForm, ai_model: e.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#006C35]"
                    >
                      {botForm.ai_provider === "openai" ? (
                        <option value="gpt-4o">GPT-4o</option>
                      ) : (
                        <option value="gemini-3.6-flash">Gemini 3.6 Flash</option>
                      )}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-bold text-gray-700">
                      وصف البوت
                    </label>
                    <input
                      value={botForm.description}
                      onChange={(e) =>
                        setBotForm({
                          ...botForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="اكتب وصفاً مختصراً لوظيفة البوت"
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#006C35]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-bold text-gray-700">
                      تعليمات البوت - System Prompt *
                    </label>
                    <textarea
                      rows={9}
                      value={botForm.system_prompt}
                      onChange={(e) =>
                        setBotForm({
                          ...botForm,
                          system_prompt: e.target.value,
                        })
                      }
                      placeholder="أنت مساعد ذكي متخصص في...&#10;مهمتك هي...&#10;يجب عليك..."
                      className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-7 outline-none focus:border-[#006C35]"
                    />
                    <p className="mt-2 text-xs text-gray-400">
                      هذه التعليمات تحدد شخصية البوت وطريقة إجابته. يمكنك تعديلها لاحقاً.
                    </p>
                  </div>

                  {!editingBot && (
                    <div className="md:col-span-2 rounded-2xl border border-dashed border-[#006C35]/40 bg-green-50/50 p-5">
                      <div className="mb-3 flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-[#006C35]">
                          <Upload size={22} />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-gray-800">
                            ملف معرفة البوت
                          </h4>
                          <p className="mt-1 text-xs text-gray-500">
                            اختياري — سيتم رفع الملف وربطه بالبوت تلقائياً ثم معالجته.
                          </p>
                        </div>
                      </div>

                      <label className="mb-2 block text-sm font-bold text-gray-700">
                        اختر ملفاً من جهازك
                      </label>

                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.txt,.md,.csv"
                        onChange={(e) =>
                          setBotFormFile(e.target.files?.[0] ?? null)
                        }
                        className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm"
                      />

                      {botFormFile && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-100 bg-white p-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText
                              size={19}
                              className="shrink-0 text-[#006C35]"
                            />
                            <div className="min-w-0">
                              <p className="break-all text-sm font-bold text-gray-700">
                                {botFormFile.name}
                              </p>
                              <p className="text-xs text-gray-400">
                                {formatSize(botFormFile.size)}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setBotFormFile(null)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                            aria-label="إزالة الملف"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      )}

                      <p className="mt-3 text-xs leading-6 text-gray-500">
                        الملفات المدعومة: PDF وDOC وDOCX وTXT وMD وCSV.
                        الحد الأقصى 20 MB.
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={saveBot}
                    disabled={savingBot}
                    className="flex items-center gap-2 rounded-xl bg-[#006C35] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {savingBot ? (
                      <Loader2 className="animate-spin" size={17} />
                    ) : (
                      <Save size={17} />
                    )}
                    {savingBot
                      ? "جاري الحفظ والرفع..."
                      : editingBot
                        ? "حفظ التعديلات"
                        : "إنشاء البوت"}
                  </button>

                  <button
                    onClick={cancelBotForm}
                    disabled={savingBot}
                    className="rounded-xl bg-gray-100 px-6 py-3 text-sm font-bold text-gray-600 disabled:opacity-50"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {botsLoading ? (
              <LoadingState text="جاري تحميل البوتات..." />
            ) : filteredBots.length === 0 ? (
              <EmptyState
                icon={Bot}
                title={globalSearchTerm ? "لا توجد نتائج" : "لا توجد بوتات حتى الآن"}
                description={
                  globalSearchTerm
                    ? "لم يتم العثور على بوتات تطابق بحثك."
                    : isAdmin
                      ? "لم يتم إنشاء أي بوت في النظام حتى الآن."
                      : "لم تنشئ أي بوت بعد. اضغط على إنشاء بوت جديد للبدء."
                }
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredBots.map((bot) => (
                  <div
                    key={bot.id}
                    className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-[#006C35]">
                        <Bot size={25} />
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                          bot.status
                        )}`}
                      >
                        {bot.status === "active" ? "نشط" : bot.status === "archived" ? "معطّل" : "مسودة"}
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-extrabold text-gray-800">
                      {bot.name}
                    </h3>

                    <p className="mt-2 min-h-12 text-sm leading-6 text-gray-500">
                      {bot.description || "لا يوجد وصف لهذا البوت."}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-lg bg-blue-50 px-2 py-1 font-bold text-blue-700">
                        {bot.ai_provider === "openai" ? "OpenAI" : "Gemini"}
                      </span>
                      <span className="rounded-lg bg-gray-100 px-2 py-1 font-bold text-gray-700">
                        {bot.ai_model || "gemini-3.6-flash"}
                      </span>
                    </div>

                    {isAdmin && (
                      <p className="mt-3 break-all text-xs text-gray-400">
                        صاحب البوت: {bot.owner_id}
                      </p>
                    )}

                    <p className="mt-4 text-xs text-gray-400">
                      تاريخ الإنشاء: {formatDate(bot.created_at)}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                      <button
                        onClick={() => startEditBot(bot)}
                        className="flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-700"
                      >
                        <Edit3 size={14} />
                        تعديل
                      </button>

                      <button
                        onClick={() => toggleBotStatus(bot)}
                        disabled={processingId === bot.id}
                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-40 ${
                          bot.status === "active"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-green-50 text-green-700"
                        }`}
                      >
                        {bot.status === "active" ? (
                          <>
                            <PowerOff size={14} />
                            تعطيل
                          </>
                        ) : (
                          <>
                            <Power size={14} />
                            تفعيل
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => deleteBot(bot)}
                        disabled={processingId === bot.id}
                        className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                        حذف
                      </button>

                      <button
                        onClick={() => openSection("knowledge")}
                        className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-[#006C35]"
                      >
                        <Database size={14} />
                        المعرفة
                      </button>

                      <button
                        onClick={() => openChatForBot(bot)}
                        disabled={bot.status !== "active"}
                        className="flex items-center gap-2 rounded-lg bg-[#006C35] px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <MessageSquare size={14} />
                        تجربة
                      </button>

                      <button
                        onClick={() => copyEmbedLink(bot)}
                        className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"
                      >
                        <Copy size={14} />
                        {copiedBotId === bot.id
                          ? "تم النسخ"
                          : "نسخ لينك المشاركة"}
                      </button>
                    </div>

                    {isAdmin && (
                      <details className="mt-4">
                        <summary className="cursor-pointer text-sm font-bold text-[#006C35]">
                          عرض System Prompt
                        </summary>
                        <pre className="mt-3 max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-gray-50 p-3 text-xs leading-6 text-gray-700">
                          {bot.system_prompt}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSection === "knowledge" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-100 bg-white p-6">
              <div className="mb-5 flex items-center gap-3">
                <Upload className="text-[#006C35]" size={24} />
                <div>
                  <h2 className="font-extrabold text-gray-800">
                    رفع ملف معرفة جديد
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    الحد الأقصى 20 MB للملف الواحد. المعالجة تبدأ بعد ربط الملف ببوت.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.md,.csv"
                  onChange={(e) =>
                    setSelectedFile(e.target.files?.[0] ?? null)
                  }
                  className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm"
                />

                <button
                  onClick={uploadKnowledgeFile}
                  disabled={!selectedFile || uploading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#006C35] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {uploading ? (
                    <Loader2 className="animate-spin" size={17} />
                  ) : (
                    <Upload size={17} />
                  )}
                  {uploading ? "جاري الرفع..." : "رفع الملف"}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6">
              <h2 className="mb-5 text-lg font-extrabold text-gray-800">
                {isAdmin ? "جميع ملفات المعرفة" : "ملفاتي"}
              </h2>

              {filesLoading ? (
                <LoadingState text="جاري تحميل الملفات..." />
              ) : filteredFiles.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title={globalSearchTerm ? "لا توجد نتائج" : "لا توجد ملفات"}
                  description={
                    globalSearchTerm
                      ? "لم يتم العثور على ملفات تطابق بحثك."
                      : "ستظهر ملفات المعرفة هنا بعد رفعها."
                  }
                />
              ) : (
                <div className="space-y-4">
                  {filteredFiles.map((file) => {
                    const linkedBots = botLinks.filter(
                      (link) => link.knowledge_file_id === file.id
                    );

                    const isProcessingThisFile = processingFiles.has(file.id);
                    const canReprocess =
                      ["failed", "uploaded"].includes(file.status) &&
                      linkedBots.length > 0 &&
                      !isProcessingThisFile;

                    return (
                      <div
                        key={file.id}
                        className="rounded-xl border border-gray-100 p-4"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                              <FileText size={22} />
                            </div>
                            <div className="min-w-0">
                              <h3 className="break-all font-bold text-gray-800">
                                {file.file_name}
                              </h3>
                              <p className="mt-1 text-xs text-gray-500">
                                {formatSize(file.size_bytes)} ·{" "}
                                {formatDate(file.created_at)}
                              </p>
                              <p className="mt-1 break-all text-xs text-gray-400">
                                النوع: {file.mime_type || "غير معروف"}
                              </p>
                              <p className="mt-1 break-all text-xs text-gray-400">
                                المالك: {file.owner_id}
                              </p>
                              {file.error_message && (
                                <p className="mt-2 text-xs text-red-600">
                                  {file.error_message}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <span
                              className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                                file.status
                              )}`}
                            >
                              {fileStatusLabel(file.status)}
                            </span>

                            {isProcessingThisFile && (
                              <span className="flex items-center gap-1 text-xs text-[#006C35]">
                                <Loader2
                                  className="animate-spin"
                                  size={13}
                                />
                                جاري المعالجة...
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 border-t border-gray-100 pt-4">
                          <p className="mb-3 text-xs font-bold text-gray-500">
                            البوتات المرتبطة بهذا الملف
                          </p>

                          {linkedBots.length === 0 ? (
                            <p className="text-xs text-gray-400">
                              هذا الملف غير مرتبط بأي بوت.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {linkedBots.map((link) => {
                                const linkedBot = bots.find(
                                  (bot) => bot.id === link.bot_id
                                );

                                return (
                                  <span
                                    key={link.bot_id}
                                    className="rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-[#006C35]"
                                  >
                                    {linkedBot?.name || link.bot_id}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:flex-wrap">
                          <select
                            value={linkBotId}
                            onChange={(e) => setLinkBotId(e.target.value)}
                            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                          >
                            <option value="">اختر بوتاً لربط الملف به</option>
                            {bots.map((bot) => (
                              <option key={bot.id} value={bot.id}>
                                {bot.name}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => linkFileToBot(file)}
                            disabled={
                              linkingFileId === file.id ||
                              isProcessingThisFile
                            }
                            className="flex items-center justify-center gap-2 rounded-xl bg-green-50 px-4 py-2 text-sm font-bold text-[#006C35] disabled:opacity-50"
                          >
                            <Link2 size={16} />
                            ربط بالبوت
                          </button>

                          <button
                            onClick={() => openKnowledgeFile(file)}
                            className="flex items-center justify-center gap-2 rounded-xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700"
                          >
                            <Eye size={16} />
                            فتح الملف
                          </button>

                          {canReprocess && (
                            <button
                              onClick={() => reprocessKnowledgeFile(file)}
                              className="flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-2 text-sm font-bold text-amber-700"
                            >
                              <RotateCcw size={16} />
                              إعادة المعالجة
                            </button>
                          )}

                          <button
                            onClick={() => deleteKnowledgeFile(file)}
                            disabled={
                              processingId === file.id ||
                              isProcessingThisFile
                            }
                            className="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-2 text-sm font-bold text-red-600 disabled:opacity-50"
                          >
                            <Trash2 size={16} />
                            حذف
                          </button>
                        </div>

                        {linkedBots.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {linkedBots.map((link) => (
                              <button
                                key={link.bot_id}
                                onClick={() =>
                                  unlinkFile(link.bot_id, file.id)
                                }
                                disabled={isProcessingThisFile}
                                className="flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-600 disabled:opacity-50"
                              >
                                <Unlink size={13} />
                                إلغاء ربط{" "}
                                {bots.find((bot) => bot.id === link.bot_id)
                                  ?.name ?? "البوت"}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === "chat" && (
          <div className="space-y-6">
            {!chatBot ? (
              <EmptyState
                icon={MessageSquare}
                title="اختر بوتاً للتجربة"
                description="اذهب إلى قسم البوتات واضغط على زر تجربة لأي بوت نشط."
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                <div className="flex h-[68px] items-center justify-between border-b border-white/10 bg-[#075332] px-5 text-white">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                      <Bot size={20} />
                    </div>
                    <div className="min-w-0">
                      <h1 className="truncate text-sm font-bold sm:text-base">
                        {chatBot.name}
                      </h1>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/70">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#82D9A6]" />
                        <span>متاح الآن</span>
                        <span className="text-white/30">|</span>
                        <span>مساعد ذكي</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white p-1 shadow-sm">
                      <Image
                        src="/images/saudi-emblem.png"
                        alt="شعار المملكة العربية السعودية"
                        width={40}
                        height={40}
                        priority
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <button
                      onClick={() => openSection("bots")}
                      className="rounded-lg bg-white/15 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/25"
                    >
                      العودة إلى البوتات
                    </button>
                  </div>
                </div>

                <section
                  ref={chatScrollRef}
                  className="min-h-0 flex-1 overflow-y-auto bg-[#F7F9F7]"
                  style={{ maxHeight: "60vh", minHeight: "360px" }}
                >
                  <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 py-7 sm:px-8 sm:py-10">
                    {chatMessages.length === 0 && (
                      <div className="flex flex-1 flex-col items-center justify-center py-8">
                        <div className="mb-5 flex items-center gap-2 rounded-full border border-[#006C35]/10 bg-white px-4 py-2">
                          <Sparkles size={14} className="text-[#B18A26]" />
                          <span className="text-xs font-semibold text-[#006C35]">
                            المساعد الذكي
                          </span>
                        </div>

                        <h2 className="max-w-2xl text-center text-2xl font-extrabold leading-relaxed tracking-tight text-[#123B27] sm:text-3xl">
                          مرحباً بك في {chatBot.name}
                        </h2>

                        <p className="mt-3 max-w-md text-center text-sm leading-7 text-gray-500">
                          يسعدنا مساعدتك
                          <br />
                          اكتب سؤالك وسنقدم لك المعلومات التي تحتاجها
                        </p>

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
                            {[
                              "ما الخدمات التي تقدمونها؟",
                              "كيف يمكنني التواصل معكم؟",
                              "أريد معرفة المزيد من المعلومات",
                            ].map((suggestion, index) => (
                              <button
                                key={suggestion}
                                type="button"
                                onClick={() => setChatInput(suggestion)}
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

                    {chatMessages.map((message) => (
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

                    {chatSending && (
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

                <div className="border-t border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-8">
                  <div className="mx-auto max-w-4xl">
                    <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-[#FAFBFA] p-2 transition-all focus-within:border-[#006C35]/40 focus-within:bg-white focus-within:shadow-sm">
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            sendChatMessage();
                          }
                        }}
                        placeholder="اكتب سؤالك هنا..."
                        disabled={chatSending}
                        className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 disabled:opacity-50"
                      />

                      <button
                        onClick={sendChatMessage}
                        disabled={chatSending || !chatInput.trim()}
                        aria-label="إرسال الرسالة"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#006C35] text-white transition-all hover:bg-[#00552A] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {chatSending ? (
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
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === "conversations" && (
          <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-2xl border border-gray-100 bg-white p-5">
              <h2 className="mb-5 text-lg font-extrabold text-gray-800">
                قائمة المحادثات
              </h2>

              {conversationsLoading ? (
                <LoadingState />
              ) : conversations.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="لا توجد محادثات"
                  description="ستظهر المحادثات هنا بعد تسجيلها في قاعدة البيانات."
                />
              ) : (
                <div className="space-y-3">
                  {conversations.map((conversation) => {
                    const bot = bots.find(
                      (item) => item.id === conversation.bot_id
                    );
                    const active =
                      selectedConversation?.id === conversation.id;

                    return (
                      <button
                        key={conversation.id}
                        onClick={() => openConversation(conversation)}
                        className={`w-full rounded-xl border p-4 text-right transition ${
                          active
                            ? "border-[#006C35] bg-green-50"
                            : "border-gray-100 hover:bg-gray-50"
                        }`}
                      >
                        <h3 className="font-extrabold text-gray-800">
                          {conversation.title || "محادثة بدون عنوان"}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          البوت: {bot?.name || conversation.bot_id}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {formatDate(conversation.updated_at)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5">
              {!selectedConversation ? (
                <EmptyState
                  icon={MessageSquare}
                  title="اختر محادثة"
                  description="اختر محادثة من القائمة لعرض رسائلها."
                />
              ) : (
                <div>
                  <div className="mb-4 border-b border-gray-100 pb-4">
                    <h2 className="text-lg font-extrabold text-gray-800">
                      {selectedConversation.title || "محادثة بدون عنوان"}
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(selectedConversation.created_at)}
                    </p>
                  </div>

                  {messagesLoading ? (
                    <LoadingState text="جاري تحميل الرسائل..." />
                  ) : messages.length === 0 ? (
                    <EmptyState
                      icon={MessageSquare}
                      title="لا توجد رسائل"
                      description="هذه المحادثة لا تحتوي على رسائل."
                    />
                  ) : (
                    <div className="space-y-3">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={`rounded-xl p-3 text-sm leading-7 ${
                            message.role === "user"
                              ? "bg-gray-50 text-gray-800"
                              : message.role === "assistant"
                                ? "bg-green-50 text-gray-800"
                                : "bg-amber-50 text-gray-800"
                          }`}
                        >
                          <p className="mb-1 text-xs font-bold text-gray-500">
                            {message.role === "user"
                              ? "المستخدم"
                              : message.role === "assistant"
                                ? "البوت"
                                : "النظام"}
                          </p>
                          <p className="whitespace-pre-wrap">
                            {message.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === "profile" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-100 bg-white p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#006C35]/10 text-2xl font-extrabold text-[#006C35]">
                  {user.name?.trim().charAt(0) || "م"}
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-gray-800">
                    {user.name || "مستخدم"}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">{user.email}</p>
                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                      user.role
                    )}`}
                  >
                    {user.role}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6">
              <h3 className="mb-4 text-lg font-extrabold text-gray-800">
                بيانات الحساب
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-400">الاسم</p>
                  <p className="mt-1 font-bold text-gray-800">
                    {user.name || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-400">البريد الإلكتروني</p>
                  <p className="mt-1 break-all font-bold text-gray-800">
                    {user.email}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-400">الدور</p>
                  <p className="mt-1 font-bold text-gray-800">{user.role}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-400">الحالة</p>
                  <p className="mt-1 font-bold text-gray-800">{user.status}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="flex min-h-screen items-center justify-center bg-[#F7FAF7]"
        >
          <LoadingState text="جاري تحميل مساحة العمل..." />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}