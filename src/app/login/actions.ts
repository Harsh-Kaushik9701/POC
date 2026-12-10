"use server";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, t } from "@/db";
import { verifyPassword } from "@/lib/password";
import { setSession } from "@/lib/session";
import { audit } from "@/server/audit";

export type EmailLoginState = { error?: string } | null;

export async function emailLogin(_prev: EmailLoginState, formData: FormData): Promise<EmailLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Email and password are required." };

  const [user] = await db
    .select()
    .from(t.users)
    .where(eq(sql`lower(${t.users.email})`, email))
    .limit(1);

  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return { error: "Invalid email or password." };
  }

  if (user.status !== "active") {
    return { error: user.status === "pending" ? "Please activate your account using your invitation link first." : "This account is inactive." };
  }

  await setSession(user.id);
  await audit(user.id, "auth.login", "user", user.id, { via: "/login" });

  if (user.role === "employee") {
    return { error: "Employees do not have web portal access." };
  }
  if (user.role === "admin" || user.role === "owner") {
    redirect("/admin/employees");
  }
  redirect("/home");
}
