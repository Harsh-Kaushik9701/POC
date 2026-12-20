"use server";
import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { db, t } from "@/db";
import { hashPassword } from "@/lib/password";
import { requireUser } from "@/lib/session";
import { audit } from "@/server/audit";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const MobileUserSchema = z.object({
  id: z.string().uuid().optional(),
  email: z.string().email("Please enter a valid login email"),
  password: z.string().optional().or(z.literal("")),
  name: z.string().min(1, "Name is required").max(100),
  timezone: z.string().min(1).default("Australia/Brisbane"),
  departmentCode: z.string().max(20).optional().or(z.literal("")),
  allowAddProjects: z.enum(["true", "false"]).default("false"),
  gpsMode: z.enum(["approx", "none", "global"]).default("global"),
  crewSetting: z.enum(["self", "all"]).default("self"),
  worksSetting: z.enum(["dispatched", "all"]).default("all"),
  activitySetting: z.enum(["dispatched", "all"]).default("all"),
  locktagRequired: z.enum(["true", "false"]).default("false"),
  canClockEveryoneOut: z.enum(["true", "false"]).default("false"),
  active: z.enum(["true", "false"]).default("true"),
});

export type DeviceFormState = { error?: string } | null;

export async function saveMobileUser(_prev: DeviceFormState, f: FormData): Promise<DeviceFormState> {
  const actor = await requireUser("setup.system");

  const parsed = MobileUserSchema.safeParse({
    id: s(f, "id") || undefined,
    email: s(f, "email").toLowerCase(),
    password: String(f.get("password") ?? ""),
    name: s(f, "name"),
    timezone: s(f, "timezone") || "Australia/Brisbane",
    departmentCode: s(f, "departmentCode"),
    allowAddProjects: s(f, "allowAddProjects") || "false",
    gpsMode: s(f, "gpsMode") || "global",
    crewSetting: s(f, "crewSetting") || "self",
    worksSetting: s(f, "worksSetting") || "all",
    activitySetting: s(f, "activitySetting") || "all",
    locktagRequired: s(f, "locktagRequired") || "false",
    canClockEveryoneOut: s(f, "canClockEveryoneOut") || "false",
    active: s(f, "active") || "true",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form fields." };
  }

  const d = parsed.data;
  if (!d.id && (!d.password || d.password.length < 6)) {
    return { error: "Password must be at least 6 characters." };
  }
  if (d.id && d.password && d.password.length < 6) {
    return { error: "New password must be at least 6 characters." };
  }

  const dup = await db
    .select({ id: t.mobileUsers.id })
    .from(t.mobileUsers)
    .where(d.id ? and(eq(sql`lower(${t.mobileUsers.email})`, d.email), ne(t.mobileUsers.id, d.id)) : eq(sql`lower(${t.mobileUsers.email})`, d.email))
    .limit(1);
  if (dup.length) return { error: `Email ${d.email} is already used by another mobile user.` };

  const values = {
    email: d.email,
    name: d.name,
    timezone: d.timezone,
    departmentCode: d.departmentCode || null,
    allowAddProjects: d.allowAddProjects === "true",
    gpsMode: d.gpsMode,
    crewSetting: d.crewSetting,
    worksSetting: d.worksSetting,
    activitySetting: d.activitySetting,
    locktagRequired: d.locktagRequired === "true",
    canClockEveryoneOut: d.canClockEveryoneOut === "true",
    active: d.active === "true",
  };

  try {
    if (d.id) {
      await db
        .update(t.mobileUsers)
        .set({
          ...values,
          ...(d.password ? { passwordHash: hashPassword(d.password) } : {}),
        })
        .where(eq(t.mobileUsers.id, d.id));

      await audit(actor.id, "mobile_user.update", "mobile_user", d.id, { email: d.email, name: d.name });
      revalidatePath("/admin/devices");
      revalidatePath(`/admin/devices/${d.id}`);
      redirect(`/admin/devices/${d.id}?ok=${encodeURIComponent("Mobile user saved.")}`);
    }

    const [site] = await db.select().from(t.sites).limit(1);
    const [mu] = await db
      .insert(t.mobileUsers)
      .values({
        ...values,
        siteId: site.id,
        passwordHash: hashPassword(d.password!),
      })
      .returning();

    await audit(actor.id, "mobile_user.create", "mobile_user", mu.id, { email: mu.email, name: mu.name });
    revalidatePath("/admin/devices");
    redirect(`/admin/devices?ok=${encodeURIComponent(`Mobile user ${mu.name} added.`)}`);
  } catch (e) {
    unstable_rethrow(e);
    return { error: (e as Error).message || "Could not save mobile user." };
  }
}

export async function deleteMobileUser(f: FormData) {
  const actor = await requireUser("setup.system");
  const id = s(f, "id");
  await db.delete(t.mobileUsers).where(eq(t.mobileUsers.id, id));
  await audit(actor.id, "mobile_user.delete", "mobile_user", id);
  revalidatePath("/admin/devices");
  redirect(`/admin/devices?ok=${encodeURIComponent("Mobile user removed.")}`);
}
