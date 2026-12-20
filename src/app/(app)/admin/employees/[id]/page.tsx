import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { money } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { OnboardingForm } from "../OnboardingForm";
import { ToggleActiveButton } from "../ToggleActiveButton";

export const metadata = { title: "Employee profile" };
export const dynamic = "force-dynamic";

export default async function AdminEmployeeProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const u = await requireUser("setup.people");
  const { id } = await params;
  const sp = await searchParams;
  const showRates = can(u.role, "costs.view");

  const [empRow] = await db
    .select({ e: t.employees, d: t.departments, s: t.sites })
    .from(t.employees)
    .leftJoin(t.departments, eq(t.departments.id, t.employees.departmentId))
    .leftJoin(t.sites, eq(t.sites.id, t.employees.siteId))
    .where(eq(t.employees.id, id))
    .limit(1);

  if (!empRow) notFound();
  const emp = empRow.e;

  const [depts, acts, activityRates] = await Promise.all([
    db.select().from(t.departments),
    db.select().from(t.activityTypes),
    db.select().from(t.employeeActivityRates).where(eq(t.employeeActivityRates.employeeId, emp.id)),
  ]);

  const fullName = [emp.firstName, emp.lastName].filter(Boolean).join(" ");
  const actRate =
    emp.activityRateCents != null || emp.activityRateType
      ? [
          emp.activityRateType,
          emp.activityRateCents != null
            ? `${money(emp.activityRateCents)}/${emp.activityRateUnit === "instance" ? "instance" : "hr"}`
            : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : "–";

  return (
    <>
      <div className="pagehead">
        <div className="row" style={{ gap: 14, alignItems: "center" }}>
          {emp.photoKey && (
            <img
              src={`/api/v1/photos/${emp.photoKey}`}
              alt={fullName}
              style={{ width: 52, height: 52, objectFit: "cover", borderRadius: "var(--r)", border: "1px solid var(--line)" }}
            />
          )}
          <div>
            <div className="eyebrow">
              <Link href="/admin/employees">Admin / Employees</Link>
            </div>
            <h1>{fullName}</h1>
            <p className="sub">
              {emp.code} · {emp.trade || "Employee"} · {emp.active ? "Active" : "Inactive"}
            </p>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <ToggleActiveButton employeeId={emp.id} employeeName={fullName} active={emp.active} />
          <Link className="btn" href="/admin/employees">
            Back to directory
          </Link>
        </div>
      </div>

      <Flash {...sp} />

      <section className="panel">
        <header>
          <h2>Personal &amp; employment information</h2>
        </header>
        <div className="grid2" style={{ gap: 12 }}>
          <div>
            <div className="small muted">Employee ID</div>
            <div className="mono">{emp.code}</div>
          </div>
          <div>
            <div className="small muted">Status</div>
            <div>{emp.active ? <span className="pill ok">Active</span> : <span className="pill mute">Inactive</span>}</div>
          </div>
          <div>
            <div className="small muted">Email</div>
            <div>{emp.email || "–"}</div>
          </div>
          <div>
            <div className="small muted">Phone</div>
            <div>{emp.phone || "–"}</div>
          </div>
          <div>
            <div className="small muted">Department</div>
            <div>{empRow.d?.name ?? "–"}</div>
          </div>
          <div>
            <div className="small muted">Job title</div>
            <div>{emp.trade || "–"}</div>
          </div>
          <div>
            <div className="small muted">Employment type</div>
            <div>{emp.employmentType.replace("_", " ")}</div>
          </div>
          <div>
            <div className="small muted">Start date</div>
            <div>{emp.startDate || "–"}</div>
          </div>
          <div>
            <div className="small muted">Site</div>
            <div>{empRow.s?.name ?? "–"}</div>
          </div>
          <div>
            <div className="small muted">Date created</div>
            <div>{emp.createdAt.toISOString().slice(0, 10)}</div>
          </div>
          {showRates && (
            <>
              <div>
                <div className="small muted">Normal pay rate</div>
                <div className="num">{emp.payRateCents > 0 ? `${money(emp.payRateCents)}/hr` : "–"}</div>
              </div>
              <div>
                <div className="small muted">Activity rate</div>
                <div>{actRate}</div>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="panel">
        <header>
          <h2>Edit employee</h2>
        </header>
        <OnboardingForm e={emp} depts={depts} acts={acts} showRates={showRates} initialActivityRates={activityRates} />
      </section>
    </>
  );
}
