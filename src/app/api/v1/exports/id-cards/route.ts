import { and, eq, ilike, or } from "drizzle-orm";
import { db, t } from "@/db";
import { apiUser } from "@/lib/session";
import { buildIdCardsPdf, type IdCardFormat } from "@/lib/pdf";
import { todayLocal } from "@/lib/time";
import { audit } from "@/server/audit";

const VALID_FORMATS = new Set<IdCardFormat>(["letter", "a4", "a3", "cr80"]);

export async function GET(req: Request) {
  const u = await apiUser("setup.people");
  if (u instanceof Response) return u;

  const sp = new URL(req.url).searchParams;
  const rawFmt = (sp.get("format") ?? "a4") as IdCardFormat;
  const format: IdCardFormat = VALID_FORMATS.has(rawFmt) ? rawFmt : "a4";
  const q = (sp.get("q") ?? "").trim();
  const status = sp.get("status") === "inactive" ? "inactive" : "active";

  const filters = [eq(t.employees.active, status === "active")];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.employees.code, pattern), ilike(t.employees.firstName, pattern), ilike(t.employees.lastName, pattern))!);
  }

  const [orgRows, rows] = await Promise.all([
    db.select({ name: t.organisation.tradingName }).from(t.organisation).limit(1),
    db
      .select({ e: t.employees, d: t.departments })
      .from(t.employees)
      .leftJoin(t.departments, eq(t.departments.id, t.employees.departmentId))
      .where(and(...filters))
      .orderBy(t.employees.code),
  ]);

  const companyName = orgRows[0]?.name || "Akaal Management";
  const pdf = buildIdCardsPdf(
    format,
    companyName,
    rows.map(({ e, d }) => ({
      uuid: e.id,
      code: e.code,
      name: [e.firstName, e.lastName].filter(Boolean).join(" "),
      department: d?.name ?? "",
    })),
  );

  await audit(u.id, "export.id_cards", "employee", null, { format, count: rows.length });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="Employee-Cards-${format}-${todayLocal()}.pdf"`,
    },
  });
}
