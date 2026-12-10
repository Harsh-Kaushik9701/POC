import Link from "next/link";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { Flash } from "@/components/Flash";
import { OnboardingForm } from "../OnboardingForm";

export const metadata = { title: "Add employee" };
export const dynamic = "force-dynamic";

async function nextPayrollId(): Promise<string> {
  const rows = await db.select({ code: t.employees.code }).from(t.employees);
  let max = 0;
  for (const r of rows) {
    const m = /^E(\d+)$/i.exec(r.code.trim());
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `E${String(max + 1).padStart(3, "0")}`;
}

export default async function NewEmployeePage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const u = await requireUser("setup.people");
  const sp = await searchParams;
  const [depts, acts, defaultCode] = await Promise.all([
    db.select().from(t.departments),
    db.select().from(t.activityTypes),
    nextPayrollId(),
  ]);

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">
            <Link href="/admin/employees">Admin / Employees</Link>
          </div>
          <h1>Add employee</h1>
          <p className="sub">Create a new employee record managed by administrators.</p>
        </div>
        <Link className="btn" href="/admin/employees">
          Back to directory
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>Employee onboarding</h2>
        </header>
        <OnboardingForm defaultCode={defaultCode} depts={depts} acts={acts} showRates={can(u.role, "costs.view")} />
      </section>
    </>
  );
}
