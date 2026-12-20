import { and, desc, eq, ilike, ne, or } from "drizzle-orm";
import { db, t } from "@/db";
import { apiUser } from "@/lib/session";
import { buildIdCardsPdf, type IdCardFormat } from "@/lib/pdf";
import { todayLocal } from "@/lib/time";
import { audit } from "@/server/audit";

const VALID_FORMATS = new Set<IdCardFormat>(["letter", "a4", "a3", "cr80"]);

export async function GET(req: Request) {
  const u = await apiUser("setup.jobs");
  if (u instanceof Response) return u;

  const sp = new URL(req.url).searchParams;
  const rawFmt = (sp.get("format") ?? "a4") as IdCardFormat;
  const format: IdCardFormat = VALID_FORMATS.has(rawFmt) ? rawFmt : "a4";
  const q = (sp.get("q") ?? "").trim();
  const showingArchived = sp.get("status") === "done";

  const filters = [showingArchived ? eq(t.tasks.status, "done") : ne(t.tasks.status, "done")];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.tasks.code, pattern), ilike(t.tasks.name, pattern))!);
  }

  const [orgRows, rows] = await Promise.all([
    db.select({ name: t.organisation.tradingName }).from(t.organisation).limit(1),
    db
      .select({ tk: t.tasks, p: t.projects })
      .from(t.tasks)
      .leftJoin(t.projects, eq(t.projects.id, t.tasks.projectId))
      .where(and(...filters))
      .orderBy(desc(t.tasks.createdAt)),
  ]);

  const companyName = orgRows[0]?.name || "Akaal Management";
  const pdf = buildIdCardsPdf(
    format,
    companyName,
    rows.map(({ tk, p }) => ({
      uuid: tk.id,
      code: tk.code,
      name: tk.name,
      department: p ? `${p.code} · ${p.name}` : "",
    })),
  );

  await audit(u.id, "export.task_cards", "task", null, { format, count: rows.length });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="Task-Cards-${format}-${todayLocal()}.pdf"`,
    },
  });
}
