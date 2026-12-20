import { and, desc, eq, ilike, ne, or } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { TasksDirectory, type TaskRow } from "./TasksDirectory";

export const metadata = { title: "Tasks" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function AdminTasksPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; q?: string; status?: string; page?: string }>;
}) {
  await requireUser("setup.jobs");
  const sp = await searchParams;

  const q = (sp.q ?? "").trim();
  const showingArchived = sp.status === "done";

  const filters = [showingArchived ? eq(t.tasks.status, "done") : ne(t.tasks.status, "done")];
  if (q) {
    const pattern = `%${q}%`;
    filters.push(or(ilike(t.tasks.code, pattern), ilike(t.tasks.name, pattern))!);
  }

  const [allTasks, rows] = await Promise.all([
    db.select({ id: t.tasks.id, status: t.tasks.status }).from(t.tasks),
    db
      .select()
      .from(t.tasks)
      .where(and(...filters))
      .orderBy(desc(t.tasks.createdAt)),
  ]);

  const archivedCount = allTasks.filter((x) => x.status === "done").length;
  const totalFiltered = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const rawPage = Number(sp.page ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(Math.floor(rawPage), totalPages) : 1;

  const pageRows: TaskRow[] = rows
    .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
    .map((tk) => ({
      id: tk.id,
      code: tk.code,
      name: tk.name,
      dateAdded: tk.createdAt.toISOString().slice(0, 16).replace("T", " "),
      status: tk.status,
    }));

  return (
    <>
      <Flash {...sp} />
      <TasksDirectory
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
