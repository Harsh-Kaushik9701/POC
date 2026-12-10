import { and, eq, ilike, or } from "drizzle-orm";
import { db, t } from "@/db";
import { apiUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { csvResponse, toCsv } from "@/lib/csv";
import { buildEmployeePdf } from "@/lib/pdf";
import { todayLocal } from "@/lib/time";
import { audit } from "@/server/audit";

export async function GET(req: Request) {
  const u = await apiUser("setup.people");
  if (u instanceof Response) return u;

  const sp = new URL(req.url).searchParams;
  const format = sp.get("format") === "pdf" ? "pdf" : "csv";
  const q = (sp.get("q") ?? "").trim();
  const dept = (sp.get("dept") ?? "").trim();
  const status = sp.get("status") === "active" || sp.get("status") === "inactive" ? sp.get("status") : "all";

  const filters = [];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.employees.code, pattern), ilike(t.employees.firstName, pattern), ilike(t.employees.lastName, pattern)));
  }
  if (dept) filters.push(eq(t.employees.departmentId, dept));
  if (status === "active") filters.push(eq(t.employees.active, true));
  if (status === "inactive") filters.push(eq(t.employees.active, false));

  const rows = await db
    .select({ e: t.employees, d: t.departments })
    .from(t.employees)
    .leftJoin(t.departments, eq(t.departments.id, t.employees.departmentId))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(t.employees.code);

  const showRates = can(u.role, "costs.view");
  const dateTag = todayLocal();

  await audit(u.id, "export.employees", "employee", null, { format, count: rows.length, q, dept, status });

  if (format === "pdf") {
    const pdf = buildEmployeePdf(
      "Akaal Management - Employee Directory",
      `Exported ${dateTag} · ${rows.length} employee${rows.length === 1 ? "" : "s"}`,
      rows.map(({ e, d }) => ({
        code: e.code,
        name: [e.firstName, e.lastName].filter(Boolean).join(" "),
        department: d?.name ?? "-",
        type: e.employmentType.replace("_", " "),
        status: e.active ? "Active" : "Inactive",
        rate: showRates && e.payRateCents > 0 ? `$${(e.payRateCents / 100).toFixed(2)}/hr` : "-",
      })),
    );
    return new Response(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="employees-${dateTag}.pdf"`,
      },
    });
  }

  const csvRows: (string | number | null)[][] = [
    ["Employee ID", "Full name", "Email", "Phone", "Department", "Job title", "Employment type", "Start date", "Status", ...(showRates ? ["Normal rate (AUD/hr)"] : [])],
  ];
  for (const { e, d } of rows) {
    csvRows.push([
      e.code,
      [e.firstName, e.lastName].filter(Boolean).join(" "),
      e.email,
      e.phone,
      d?.name ?? "",
      e.trade,
      e.employmentType.replace("_", " "),
      e.startDate,
      e.active ? "Active" : "Inactive",
      ...(showRates ? [e.payRateCents > 0 ? (e.payRateCents / 100).toFixed(2) : ""] : []),
    ]);
  }
  return csvResponse(`employees-${dateTag}.csv`, toCsv(csvRows));
}
