"use server";
import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { audit } from "@/server/audit";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const TaskSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().max(40).optional().or(z.literal("")),
  name: z.string().min(1, "Task name is required").max(160),
  projectId: z.string().uuid().optional().or(z.literal("")),
  status: z.enum(["ready", "in_progress", "done"]).default("ready"),
  description: z.string().max(1000).optional().or(z.literal("")),
});

export type TaskFormState = { error?: string } | null;

async function nextTaskCode(): Promise<string> {
  const rows = await db.select({ code: t.tasks.code }).from(t.tasks);
  let max = 0;
  for (const r of rows) {
    const m = /^T(\d+)$/i.exec(r.code.trim());
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `T${String(max + 1).padStart(3, "0")}`;
}

export async function saveAdminTask(_prev: TaskFormState, f: FormData): Promise<TaskFormState> {
  const actor = await requireUser("setup.jobs");

  const parsed = TaskSchema.safeParse({
    id: s(f, "id") || undefined,
    code: s(f, "code").toUpperCase(),
    name: s(f, "name"),
    projectId: s(f, "projectId"),
    status: s(f, "status") || "ready",
    description: s(f, "description"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form fields." };
  }

  const d = parsed.data;
  const code = d.code || (d.id ? "" : await nextTaskCode());
  const dup = code
    ? await db
        .select({ id: t.tasks.id })
        .from(t.tasks)
        .where(d.id ? and(eq(t.tasks.code, code), ne(t.tasks.id, d.id)) : eq(t.tasks.code, code))
        .limit(1)
    : [];
  if (dup.length) return { error: `Unique Job ID ${code} is already in use.` };

  try {
    if (d.id) {
      await db
        .update(t.tasks)
        .set({
          ...(code ? { code } : {}),
          name: d.name,
          ...(d.projectId ? { projectId: d.projectId } : {}),
          status: d.status,
          description: d.description || null,
        })
        .where(eq(t.tasks.id, d.id));

      await audit(actor.id, "task.update", "task", d.id, { code: code || undefined, status: d.status });
      revalidatePath("/admin/tasks");
      revalidatePath(`/admin/tasks/${d.id}`);
      redirect(`/admin/tasks/${d.id}?ok=${encodeURIComponent("Task saved.")}`);
    }

    let projectId = d.projectId;
    if (!projectId) {
      const [firstProject] = await db.select({ id: t.projects.id }).from(t.projects).limit(1);
      if (firstProject) {
        projectId = firstProject.id;
      } else {
        const [site] = await db.select({ id: t.sites.id }).from(t.sites).limit(1);
        const [createdProj] = await db
          .insert(t.projects)
          .values({ code: "GENERAL", name: "General Tasks", type: "internal", status: "active", siteId: site.id })
          .returning();
        projectId = createdProj.id;
      }
    }

    const [tk] = await db
      .insert(t.tasks)
      .values({
        code,
        name: d.name,
        projectId,
        standardMinutes: 60,
        status: d.status,
        description: d.description || null,
      })
      .returning();

    await audit(actor.id, "task.create", "task", tk.id, { code: tk.code });
    revalidatePath("/admin/tasks");
    redirect(`/admin/tasks?ok=${encodeURIComponent(`Task ${tk.code} added.`)}`);
  } catch (e) {
    unstable_rethrow(e);
    return { error: (e as Error).message || "Could not save task." };
  }
}

export async function bulkArchiveTasks(f: FormData) {
  const actor = await requireUser("setup.jobs");
  const ids = f.getAll("ids").map(String).filter(Boolean);
  if (!ids.length) redirect("/admin/tasks?err=Select+at+least+one+task.");

  await db.update(t.tasks).set({ status: "done" }).where(inArray(t.tasks.id, ids));
  await audit(actor.id, "task.bulk_archive", "task", null, { count: ids.length, ids });
  revalidatePath("/admin/tasks");
  redirect(`/admin/tasks?ok=${encodeURIComponent(`${ids.length} task(s) archived.`)}`);
}
