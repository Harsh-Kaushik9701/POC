import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, ne } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { TaskForm } from "../TaskForm";
import { EmployeeQrButton } from "../../employees/EmployeeQrButton";

export const metadata = { title: "Edit task" };
export const dynamic = "force-dynamic";

export default async function EditTaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  await requireUser("setup.jobs");
  const { id } = await params;
  const sp = await searchParams;

  const [[task], projects] = await Promise.all([
    db.select().from(t.tasks).where(eq(t.tasks.id, id)).limit(1),
    db
      .select({ id: t.projects.id, code: t.projects.code, name: t.projects.name })
      .from(t.projects)
      .where(ne(t.projects.status, "closed"))
      .orderBy(t.projects.code),
  ]);

  if (!task) notFound();

  return (
    <>
      <div className="pagehead">
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <EmployeeQrButton uuid={task.id} code={task.code} name={task.name} />
          <div>
            <div className="eyebrow">
              <Link href="/admin/tasks">Admin / Tasks</Link>
            </div>
            <h1>
              {task.code} · {task.name}
            </h1>
            <p className="sub">Status: {task.status === "done" ? "Archived" : "Active"}</p>
          </div>
        </div>
        <Link className="btn" href="/admin/tasks">
          Back to list
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>Edit task</h2>
        </header>
        <TaskForm tk={task} projects={projects} />
      </section>
    </>
  );
}
