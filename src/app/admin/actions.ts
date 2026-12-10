"use server";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, t } from "@/db";
import { verifyPassword } from "@/lib/password";
import { setSession } from "@/lib/session";
import { audit } from "@/server/audit";

export type AdminLoginState = { error?: string } | null;

export async function adminLogin(_prev: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const [user] = await db
    .select()
    .from(t.users)
    .where(eq(sql`lower(${t.users.email})`, email))
    .limit(1);

  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return { error: "Invalid email or password." };
  }

  if (user.role !== "admin" && user.role !== "owner") {
    return { error: "This account does not have administrator access." };
  }

  if (user.status !== "active") {
    return { error: "This account is inactive." };
  }

  await setSession(user.id);
  await audit(user.id, "auth.login", "user", user.id, { via: "/admin" });
  redirect("/admin/employees");
}
