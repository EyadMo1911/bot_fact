
import { createClient } from "@/lib/supabase/client";

export type UserRole = "ADMIN" | "EMPLOYEE";
export type UserStatus = "PENDING" | "APPROVED" | "REJECTED" | "DISABLED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export async function login(
  email: string,
  password: string
): Promise<User> {
  const supabase = createClient();

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (authError || !authData.user) {
    throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, status")
    .eq("id", authData.user.id)
    .single();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    throw new Error("تعذر العثور على بيانات حسابك.");
  }

  if (!["ADMIN", "EMPLOYEE"].includes(profile.role)) {
    await supabase.auth.signOut();
    throw new Error("صلاحيات الحساب غير صحيحة.");
  }

  if (!["PENDING", "APPROVED", "REJECTED", "DISABLED"].includes(profile.status)) {
    await supabase.auth.signOut();
    throw new Error("حالة الحساب غير معروفة. تواصل مع الإدارة.");
  }

  if (profile.status === "REJECTED") {
    await supabase.auth.signOut();
    throw new Error("تم رفض طلب إنشاء حسابك.");
  }

  if (profile.status === "DISABLED") {
    await supabase.auth.signOut();
    throw new Error("تم تعطيل حسابك. يرجى التواصل مع الإدارة.");
  }

  return {
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    role: profile.role,
    status: profile.status,
  };
}

export async function getUser(): Promise<User | null> {
  const supabase = createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError || !authData.user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, status")
    .eq("id", authData.user.id)
    .single();

  if (
    error ||
    !profile ||
    !["ADMIN", "EMPLOYEE"].includes(profile.role) ||
    !["PENDING", "APPROVED"].includes(profile.status)
  ) {
    await supabase.auth.signOut();
    return null;
  }

  return {
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    role: profile.role,
    status: profile.status,
  };
}

export async function logout(): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}
