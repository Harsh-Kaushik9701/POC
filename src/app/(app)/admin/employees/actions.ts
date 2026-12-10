"use server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { UPLOAD_DIR } from "@/lib/uploads";
import { uuidv7 } from "@/lib/uuid";
import { audit } from "@/server/audit";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const EmployeeSchema = z.object({
  id: z.string().uuid().optional(),
  fullName: z.string().min(1, "Full name is required").max(120),
  code: z.string().min(1, "Employee / Payroll ID is required").max(32),
  email: z.string().email("Please enter a valid email address").optional().or(z.literal("")),
  phone: z.string().max(40).optional().or(z.literal("")),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  trade: z.string().max(100).optional().or(z.literal("")),
  employmentType: z.enum(["full_time", "part_time", "casual", "contractor", "apprentice"]).default("full_time"),
  startDate: z.string().optional().or(z.literal("")),
  normalRate: z.string().optional().or(z.literal("")),
  activityRateType: z.string().max(80).optional().or(z.literal("")),
  activityRateUnit: z.enum(["hourly", "instance"]).default("hourly"),
  activityRateDollars: z.string().optional().or(z.literal("")),
  active: z.enum(["active", "inactive"]).default("active"),
});

export type OnboardingState = { error?: string } | null;

async function savePhoto(file: FormDataEntryValue | null): Promise<{ key?: string; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return {};
  const extMap: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const ext = extMap[file.type];
  if (!ext) return { error: "Profile photo must be a JPEG, PNG, or WebP image." };
  if (file.size > 5 * 1024 * 1024) return { error: "Profile photo must be 5 MB or smaller." };
  const key = `${uuidv7()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, key), Buffer.from(await file.arrayBuffer()));
  return { key };
}

function parseCents(raw: string | undefined): { cents: number | null; error?: string } {
  const v = (raw ?? "").trim();
  if (!v) return { cents: null };
  const num = Number(v);
  if (Number.isNaN(num) || num < 0) return { cents: null, error: "Dollar amounts must be 0 or greater." };
  return { cents: Math.round(num * 100) };
}

export async function onboardEmployee(_prev: OnboardingState, f: FormData): Promise<OnboardingState> {
  const actor = await requireUser("setup.people");

  const parsed = EmployeeSchema.safeParse({
    id: s(f, "id") || undefined,
    fullName: s(f, "fullName"),
    code: s(f, "code").toUpperCase(),
    email: s(f, "email").toLowerCase(),
    phone: s(f, "phone"),
    departmentId: s(f, "departmentId"),
    trade: s(f, "trade"),
    employmentType: s(f, "employmentType") || "full_time",
    startDate: s(f, "startDate"),
    normalRate: s(f, "normalRate"),
    activityRateType: s(f, "activityRateType"),
    activityRateUnit: s(f, "activityRateUnit") || "hourly",
    activityRateDollars: s(f, "activityRateDollars"),
    active: s(f, "active") || "active",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form fields." };
  }

  const d = parsed.data;

  const normal = parseCents(d.normalRate);
  if (normal.error) return { error: normal.error };
  const payRateCents = normal.cents ?? 0;
  const costRateCents = Math.round(payRateCents * 1.38);

  const act = parseCents(d.activityRateDollars);
  if (act.error) return { error: act.error };
  const activityRateType = d.activityRateType || null;
  const activityRateCents = act.cents;
  const activityRateUnit = activityRateType || activityRateCents != null ? d.activityRateUnit : null;

  const photo = await savePhoto(f.get("photo"));
  if (photo.error) return { error: photo.error };

  const nameParts = d.fullName.split(/\s+/);
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ");

  const dupCode = await db
    .select({ id: t.employees.id })
    .from(t.employees)
    .where(d.id ? and(eq(t.employees.code, d.code), ne(t.employees.id, d.id)) : eq(t.employees.code, d.code))
    .limit(1);
  if (dupCode.length) return { error: `Employee ID ${d.code} is already in use.` };

  if (d.email) {
    const dupEmpEmail = await db
      .select({ id: t.employees.id })
      .from(t.employees)
      .where(
        d.id
          ? and(eq(sql`lower(${t.employees.email})`, d.email), ne(t.employees.id, d.id))
          : eq(sql`lower(${t.employees.email})`, d.email),
      )
      .limit(1);
    if (dupEmpEmail.length) return { error: `Email ${d.email} is already assigned to another employee.` };
  }

  try {
    if (d.id) {
      await db
        .update(t.employees)
        .set({
          code: d.code,
          firstName,
          lastName,
          email: d.email || null,
          phone: d.phone || null,
          departmentId: d.departmentId || null,
          trade: d.trade || "General",
          employmentType: d.employmentType,
          startDate: d.startDate || null,
          payRateCents,
          costRateCents,
          activityRateType,
          activityRateUnit,
          activityRateCents,
          active: d.active === "active",
          ...(photo.key ? { photoKey: photo.key } : {}),
        })
        .where(eq(t.employees.id, d.id));

      await audit(actor.id, "employee.update", "employee", d.id, { code: d.code, active: d.active === "active" });
      revalidatePath("/admin/employees");
      revalidatePath(`/admin/employees/${d.id}`);
      redirect(`/admin/employees/${d.id}?ok=${encodeURIComponent("Employee details saved.")}`);
    }

    const [site] = await db.select().from(t.sites).limit(1);
    const [pattern] = await db.select().from(t.workPatterns).limit(1);

    const [emp] = await db
      .insert(t.employees)
      .values({
        code: d.code,
        firstName,
        lastName,
        email: d.email || null,
        phone: d.phone || null,
        departmentId: d.departmentId || null,
        trade: d.trade || "General",
        employmentType: d.employmentType,
        startDate: d.startDate || null,
        payRateCents,
        costRateCents,
        activityRateType,
        activityRateUnit,
        activityRateCents,
        photoKey: photo.key ?? null,
        active: d.active === "active",
        siteId: site.id,
        workPatternId: pattern.id,
        colour: `hsl(${Math.floor(Math.random() * 360)} 45% 38%)`,
      })
      .returning();

    await audit(actor.id, "employee.create", "employee", emp.id, { code: emp.code });
    revalidatePath("/admin/employees");
    redirect(`/admin/employees?ok=${encodeURIComponent(`Employee ${emp.code} added.`)}`);
  } catch (e) {
    unstable_rethrow(e);
    return { error: (e as Error).message || "Could not save employee." };
  }
}

export async function toggleEmployeeActive(f: FormData) {
  const actor = await requireUser("setup.people");
  const employeeId = s(f, "employeeId");
  const nextActive = s(f, "active") === "1";

  await db.update(t.employees).set({ active: nextActive }).where(eq(t.employees.id, employeeId));

  await audit(actor.id, nextActive ? "employee.activate" : "employee.deactivate", "employee", employeeId);
  revalidatePath("/admin/employees");
  revalidatePath(`/admin/employees/${employeeId}`);
  redirect(`/admin/employees/${employeeId}?ok=${encodeURIComponent(nextActive ? "Employee activated." : "Employee deactivated.")}`);
}
