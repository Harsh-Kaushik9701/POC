"use server";
import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { audit } from "@/server/audit";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const ProjectSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().max(40).optional().or(z.literal("")),
  name: z.string().min(1, "Project name is required").max(160),
  status: z.enum(["active", "quoted", "on_hold", "closed"]).default("active"),
  description: z.string().max(1000).optional().or(z.literal("")),
});

async function nextProjectCode(): Promise<string> {
  const rows = await db.select({ code: t.projects.code }).from(t.projects);
  let max = 0;
  for (const r of rows) {
    const m = /^P(\d+)$/i.exec(r.code.trim());
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `P${String(max + 1).padStart(3, "0")}`;
}

export type ProjectFormState = { error?: string } | null;

export async function saveAdminProject(_prev: ProjectFormState, f: FormData): Promise<ProjectFormState> {
  const actor = await requireUser("setup.jobs");

  const parsed = ProjectSchema.safeParse({
    id: s(f, "id") || undefined,
    code: s(f, "code").toUpperCase(),
    name: s(f, "name"),
    status: s(f, "status") || "active",
    description: s(f, "description"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form fields." };
  }

  const d = parsed.data;
  const code = d.code || (d.id ? "" : await nextProjectCode());
  const dup = code
    ? await db
        .select({ id: t.projects.id })
        .from(t.projects)
        .where(d.id ? and(eq(t.projects.code, code), ne(t.projects.id, d.id)) : eq(t.projects.code, code))
        .limit(1)
    : [];
  if (dup.length) return { error: `Unique Job ID ${code} is already in use.` };

  try {
    if (d.id) {
      await db
        .update(t.projects)
        .set({
          ...(code ? { code } : {}),
          name: d.name,
          status: d.status,
          description: d.description || null,
        })
        .where(eq(t.projects.id, d.id));

      await audit(actor.id, "project.update", "project", d.id, { code: code || undefined, status: d.status });
      revalidatePath("/admin/projects");
      revalidatePath(`/admin/projects/${d.id}`);
      redirect(`/admin/projects/${d.id}?ok=${encodeURIComponent("Project saved.")}`);
    }

    const [site] = await db.select().from(t.sites).limit(1);
    const [p] = await db
      .insert(t.projects)
      .values({
        code,
        name: d.name,
        status: d.status,
        description: d.description || null,
        siteId: site.id,
      })
      .returning();

    await audit(actor.id, "project.create", "project", p.id, { code: p.code });
    revalidatePath("/admin/projects");
    redirect(`/admin/projects?ok=${encodeURIComponent(`Project ${p.code} added.`)}`);
  } catch (e) {
    unstable_rethrow(e);
    return { error: (e as Error).message || "Could not save project." };
  }
}

export async function bulkArchiveProjects(f: FormData) {
  const actor = await requireUser("setup.jobs");
  const ids = f.getAll("ids").map(String).filter(Boolean);
  if (!ids.length) redirect("/admin/projects?err=Select+at+least+one+project.");

  await db.update(t.projects).set({ status: "closed" }).where(inArray(t.projects.id, ids));
  await audit(actor.id, "project.bulk_archive", "project", null, { count: ids.length, ids });
  revalidatePath("/admin/projects");
  redirect(`/admin/projects?ok=${encodeURIComponent(`${ids.length} project(s) archived.`)}`);
}
