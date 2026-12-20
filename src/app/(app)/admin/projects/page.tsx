import { and, desc, eq, ilike, ne, or } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { ProjectsDirectory, type ProjectRow } from "./ProjectsDirectory";

export const metadata = { title: "Projects" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; q?: string; status?: string; page?: string }>;
}) {
  await requireUser("setup.jobs");
  const sp = await searchParams;

  const q = (sp.q ?? "").trim();
  const showingArchived = sp.status === "closed";

  const filters = [showingArchived ? eq(t.projects.status, "closed") : ne(t.projects.status, "closed")];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.projects.code, pattern), ilike(t.projects.name, pattern))!);
  }

  const [allProjects, rows] = await Promise.all([
    db.select({ id: t.projects.id, status: t.projects.status }).from(t.projects),
    db
      .select()
      .from(t.projects)
      .where(and(...filters))
      .orderBy(desc(t.projects.createdAt)),
  ]);

  const archivedCount = allProjects.filter((x) => x.status === "closed").length;
  const totalFiltered = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const rawPage = Number(sp.page ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(Math.floor(rawPage), totalPages) : 1;

  const pageRows: ProjectRow[] = rows
    .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
    .map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      dateAdded: p.createdAt.toISOString().slice(0, 16).replace("T", " "),
      status: p.status,
    }));

  return (
    <>
      <Flash {...sp} />
      <ProjectsDirectory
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
