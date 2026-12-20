import { ilike, or } from "drizzle-orm";
import { db, t } from "@/db";
import { apiUser } from "@/lib/session";
import { buildIdCardsPdf, type IdCardFormat } from "@/lib/pdf";
import { todayLocal } from "@/lib/time";
import { audit } from "@/server/audit";

const VALID_FORMATS = new Set<IdCardFormat>(["letter", "a4", "a3", "cr80"]);

export async function GET(req: Request) {
  const u = await apiUser("setup.system");
  if (u instanceof Response) return u;

  const sp = new URL(req.url).searchParams;
  const rawFmt = (sp.get("format") ?? "a4") as IdCardFormat;
  const format: IdCardFormat = VALID_FORMATS.has(rawFmt) ? rawFmt : "a4";
  const q = (sp.get("q") ?? "").trim();

  const [orgRows, rows] = await Promise.all([
    db.select({ name: t.organisation.tradingName }).from(t.organisation).limit(1),
    db
      .select()
      .from(t.activityTypes)
      .where(q ? or(ilike(t.activityTypes.code, `%${q}%`), ilike(t.activityTypes.name, `%${q}%`)) : undefined)
      .orderBy(t.activityTypes.code),
  ]);

  const companyName = orgRows[0]?.name || "Akaal Management";
  const pdf = buildIdCardsPdf(
    format,
    companyName,
    rows.map((a) => ({
      uuid: a.id,
      code: a.code,
      name: a.name,
      department: a.active ? "Active" : "Inactive",
    })),
  );

  await audit(u.id, "export.activity_cards", "activity_type", null, { format, count: rows.length });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="Activity-Cards-${format}-${todayLocal()}.pdf"`,
    },
  });
}
