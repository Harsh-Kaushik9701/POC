import { and, eq, ilike, or } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { initials } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { EmployeesDirectory, type DirectoryRow } from "./EmployeesDirectory";

export const metadata = { title: "Employees" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function AdminEmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; q?: string; status?: string; page?: string }>;
}) {
  await requireUser("setup.people");
  const sp = await searchParams;

  const q = (sp.q ?? "").trim();
  const showingArchived = sp.status === "inactive";

  const filters = [eq(t.employees.active, !showingArchived)];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.employees.code, pattern), ilike(t.employees.firstName, pattern), ilike(t.employees.lastName, pattern))!);
  }

  const [allEmployees, rows] = await Promise.all([
    db.select({ id: t.employees.id, active: t.employees.active }).from(t.employees),
    db
      .select({ e: t.employees, d: t.departments })
      .from(t.employees)
      .leftJoin(t.departments, eq(t.departments.id, t.employees.departmentId))
      .where(and(...filters))
      .orderBy(t.employees.code),
  ]);

  const archivedCount = allEmployees.filter((x) => !x.active).length;
  const totalFiltered = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const rawPage = Number(sp.page ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(Math.floor(rawPage), totalPages) : 1;

  const pageRows: DirectoryRow[] = rows
    .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
    .map(({ e, d }) => ({
      id: e.id,
      code: e.code,
      fullName: [e.firstName, e.lastName].filter(Boolean).join(" "),
      initials: initials(e.firstName, e.lastName),
      departmentName: d?.name ?? "",
      photoKey: e.photoKey,
      active: e.active,
    }));

  return (
    <>
      <Flash {...sp} />
      <EmployeesDirectory
        rows={pageRows}
        archivedCount={archivedCount}
        showingArchived={showingArchived}
        q={q}
        currentPage={currentPage}
        totalPages={totalPages}
        totalFiltered={totalFiltered}
      />
    </>
  );
}
