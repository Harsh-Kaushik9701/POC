import Link from "next/link";
import { ne } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { TaskForm } from "../TaskForm";

export const metadata = { title: "Add a task" };
export const dynamic = "force-dynamic";

export default async function NewTaskPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireUser("setup.jobs");
  const sp = await searchParams;
  const projects = await db
    .select({ id: t.projects.id, code: t.projects.code, name: t.projects.name })
    .from(t.projects)
    .where(ne(t.projects.status, "closed"))
    .orderBy(t.projects.code);

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">
            <Link href="/admin/tasks">Admin / Tasks</Link>
          </div>
          <h1>Add a task</h1>
          <p className="sub">A repeatable job template for a new jobsheet item each time its Barcode or NFC tag is scanned.</p>
        </div>
        <Link className="btn" href="/admin/tasks">
          Back to list
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>Task details</h2>
        </header>
        <TaskForm projects={projects} />
      </section>
    </>
  );
}
