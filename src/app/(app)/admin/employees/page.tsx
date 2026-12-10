import Link from "next/link";
import { and, eq, ilike, or } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { money } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { ExportButtons } from "./ExportButtons";
import { ToggleActiveButton } from "./ToggleActiveButton";

export const metadata = { title: "Employees" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

function pageHref(base: { q: string; dept: string; status: string }, page: number) {
  const sp = new URLSearchParams();
  if (base.q) sp.set("q", base.q);
  if (base.dept) sp.set("dept", base.dept);
  if (base.status && base.status !== "all") sp.set("status", base.status);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `/admin/employees?${qs}` : "/admin/employees";
}

export default async function AdminEmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; q?: string; dept?: string; status?: string; page?: string }>;
}) {
  const u = await requireUser("setup.people");
  const sp = await searchParams;
  const showRates = can(u.role, "costs.view");

  const q = (sp.q ?? "").trim();
  const dept = (sp.dept ?? "").trim();
  const status = sp.status === "active" || sp.status === "inactive" ? sp.status : "all";

  const filters = [];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.employees.code, pattern), ilike(t.employees.firstName, pattern), ilike(t.employees.lastName, pattern)));
  }
  if (dept) filters.push(eq(t.employees.departmentId, dept));
  if (status === "active") filters.push(eq(t.employees.active, true));
  if (status === "inactive") filters.push(eq(t.employees.active, false));

  const [allEmployees, rows, depts] = await Promise.all([
    db.select({ id: t.employees.id, active: t.employees.active }).from(t.employees),
    db
      .select({ e: t.employees, d: t.departments })
      .from(t.employees)
      .leftJoin(t.departments, eq(t.departments.id, t.employees.departmentId))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(t.employees.code),
    db.select().from(t.departments),
  ]);

  const totalCount = allEmployees.length;
  const activeCount = allEmployees.filter((x) => x.active).length;
  const inactiveCount = totalCount - activeCount;

  const totalFiltered = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const rawPage = Number(sp.page ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(Math.floor(rawPage), totalPages) : 1;
  const pageRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">Admin</div>
          <h1>Employees</h1>
          <p className="sub">Employee directory ({totalFiltered} matching).</p>
        </div>
        <div className="row" style={{ gap: 8, alignItems: "center" }}>
          <ExportButtons q={q} dept={dept} status={status} />
          <Link className="btn primary" href="/admin/employees/new">
            Add employee
          </Link>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi">
          <span className="l">Total employees</span>
          <span className="v">{totalCount}</span>
        </div>
        <div className="kpi">
          <span className="l">Active</span>
          <span className="v">{activeCount}</span>
        </div>
        <div className="kpi">
          <span className="l">Inactive</span>
          <span className="v">{inactiveCount}</span>
        </div>
        <div className="kpi">
          <span className="l">Departments</span>
          <span className="v">{depts.length}</span>
        </div>
      </div>

      <Flash {...sp} />

      <form method="get" className="panel row" style={{ padding: "12px 14px", gap: 10, alignItems: "end" }}>
        <label className="field" style={{ flex: "1 1 220px" }}>
          Search name or ID
          <input name="q" defaultValue={q} placeholder="Search by name or E001…" />
        </label>
        <label className="field" style={{ flex: "0 1 200px" }}>
          Department
          <select name="dept" defaultValue={dept}>
            <option value="">All departments</option>
            {depts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field" style={{ flex: "0 1 160px" }}>
          Status
          <select name="status" defaultValue={status}>
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <button className="btn" type="submit">
          Filter
        </button>
        {(q || dept || status !== "all") && (
          <Link className="btn" href="/admin/employees">
            Clear
          </Link>
        )}
      </form>

      <div className="tbl">
        <table>
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Job title</th>
              <th>Employment type</th>
              {showRates && <th className="num">Normal rate</th>}
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {pageRows.map(({ e, d }) => {
              const fullName = [e.firstName, e.lastName].filter(Boolean).join(" ");
              return (
                <tr key={e.id} style={e.active ? undefined : { opacity: 0.6 }}>
                  <td className="mono">{e.code}</td>
                  <td>
                    <span className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
                      {e.photoKey && (
                        <img
                          src={`/api/v1/photos/${e.photoKey}`}
                          alt=""
                          style={{ width: 26, height: 26, objectFit: "cover", borderRadius: 4 }}
                        />
                      )}
                      <b>{fullName}</b>
                    </span>
                  </td>
                  <td className="small">{d?.name ?? "–"}</td>
                  <td className="small">{e.trade || "–"}</td>
                  <td className="small">{e.employmentType.replace("_", " ")}</td>
                  {showRates && <td className="num">{e.payRateCents > 0 ? `${money(e.payRateCents)}/hr` : "–"}</td>}
                  <td>{e.active ? <span className="pill ok">Active</span> : <span className="pill mute">Inactive</span>}</td>
                  <td>
                    <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                      <Link className="btn sm" href={`/admin/employees/${e.id}`}>
                        View / Edit
                      </Link>
                      <ToggleActiveButton employeeId={e.id} employeeName={fullName} active={e.active} />
                    </div>
                  </td>
                </tr>
              );
            })}
            {!pageRows.length && (
              <tr>
                <td colSpan={showRates ? 8 : 7} className="muted">
                  No employees match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <span className="small muted">
            Page {currentPage} of {totalPages} ({totalFiltered} employees)
          </span>
          <div className="row" style={{ gap: 8 }}>
            {currentPage > 1 ? (
              <Link className="btn sm" href={pageHref({ q, dept, status }, currentPage - 1)}>
                Previous
              </Link>
            ) : (
              <span className="btn sm" style={{ opacity: 0.45, pointerEvents: "none" }}>
                Previous
              </span>
            )}
            {currentPage < totalPages ? (
              <Link className="btn sm" href={pageHref({ q, dept, status }, currentPage + 1)}>
                Next
              </Link>
            ) : (
              <span className="btn sm" style={{ opacity: 0.45, pointerEvents: "none" }}>
                Next
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
