"use server";
import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { audit } from "@/server/audit";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const ActivitySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, "Name is required").max(120),
  code: z.string().min(1, "Unique ID is required").max(40),
});

export type ActivityFormState = { error?: string } | null;

export async function saveAdminActivity(_prev: ActivityFormState, f: FormData): Promise<ActivityFormState> {
  const actor = await requireUser("setup.system");

  const parsed = ActivitySchema.safeParse({
    id: s(f, "id") || undefined,
    name: s(f, "name"),
    code: s(f, "code").toUpperCase(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form fields." };
  }

  const d = parsed.data;
  const dup = await db
    .select({ id: t.activityTypes.id })
    .from(t.activityTypes)
    .where(d.id ? and(eq(t.activityTypes.code, d.code), ne(t.activityTypes.id, d.id)) : eq(t.activityTypes.code, d.code))
    .limit(1);
  if (dup.length) return { error: `Unique ID ${d.code} is already in use.` };

  try {
    if (d.id) {
      await db
        .update(t.activityTypes)
        .set({ name: d.name, code: d.code })
        .where(eq(t.activityTypes.id, d.id));

      await audit(actor.id, "activity.update", "activity_type", d.id, { code: d.code, name: d.name });
      revalidatePath("/admin/activities");
      revalidatePath(`/admin/activities/${d.id}`);
      redirect(`/admin/activities/${d.id}?ok=${encodeURIComponent("Activity saved.")}`);
    }

    const [act] = await db
      .insert(t.activityTypes)
      .values({ code: d.code, name: d.name, active: true })
      .returning();

    await audit(actor.id, "activity.create", "activity_type", act.id, { code: act.code, name: act.name });
    revalidatePath("/admin/activities");
    redirect(`/admin/activities?ok=${encodeURIComponent(`Activity ${act.code} added.`)}`);
  } catch (e) {
    unstable_rethrow(e);
    return { error: (e as Error).message || "Could not save activity." };
  }
}

export async function toggleActivityActive(f: FormData) {
  const actor = await requireUser("setup.system");
  const id = s(f, "id");
  const nextActive = s(f, "active") === "1";

  await db.update(t.activityTypes).set({ active: nextActive }).where(eq(t.activityTypes.id, id));
  await audit(actor.id, nextActive ? "activity.enable" : "activity.disable", "activity_type", id);
  revalidatePath("/admin/activities");
  redirect("/admin/activities");
}

export async function bulkDeleteActivities(f: FormData) {
  const actor = await requireUser("setup.system");
  const ids = f.getAll("ids").map(String).filter(Boolean);
  if (!ids.length) redirect("/admin/activities?err=Select+at+least+one+activity.");

  await db.delete(t.activityTypes).where(inArray(t.activityTypes.id, ids));
  await audit(actor.id, "activity.bulk_delete", "activity_type", null, { count: ids.length, ids });
  revalidatePath("/admin/activities");
  redirect(`/admin/activities?ok=${encodeURIComponent(`${ids.length} activity(s) deleted.`)}`);
}
