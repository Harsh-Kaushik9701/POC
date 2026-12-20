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
  const showingArchived = sp.get("status") === "closed";

  const filters = [showingArchived ? eq(t.projects.status, "closed") : ne(t.projects.status, "closed")];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.projects.code, pattern), ilike(t.projects.name, pattern))!);
  }

  const [orgRows, rows] = await Promise.all([
    db.select({ name: t.organisation.tradingName }).from(t.organisation).limit(1),
    db
      .select({ p: t.projects, c: t.clients })
      .from(t.projects)
      .leftJoin(t.clients, eq(t.clients.id, t.projects.clientId))
      .where(and(...filters))
      .orderBy(desc(t.projects.createdAt)),
  ]);

  const companyName = orgRows[0]?.name || "Akaal Management";
  const pdf = buildIdCardsPdf(
    format,
    companyName,
    rows.map(({ p, c }) => ({
      uuid: p.id,
      code: p.code,
      name: p.name,
      department: c?.name ?? "",
    })),
  );

  await audit(u.id, "export.project_cards", "project", null, { format, count: rows.length });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="Project-Cards-${format}-${todayLocal()}.pdf"`,
    },
  });
}
