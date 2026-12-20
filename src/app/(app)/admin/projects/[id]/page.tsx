import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { ProjectForm } from "../ProjectForm";
import { EmployeeQrButton } from "../../employees/EmployeeQrButton";

export const metadata = { title: "Edit project" };
export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  await requireUser("setup.jobs");
  const { id } = await params;
  const sp = await searchParams;

  const [[project], mobileUsers] = await Promise.all([
    db.select().from(t.projects).where(eq(t.projects.id, id)).limit(1),
    db.select({ id: t.mobileUsers.id, email: t.mobileUsers.email, name: t.mobileUsers.name }).from(t.mobileUsers).orderBy(t.mobileUsers.email),
  ]);

  if (!project) notFound();

  return (
    <>
      <div className="pagehead">
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <EmployeeQrButton uuid={project.id} code={project.code} name={project.name} />
          <div>
            <div className="eyebrow">
              <Link href="/admin/projects">Admin / Projects</Link>
            </div>
            <h1>
              {project.code} · {project.name}
            </h1>
            <p className="sub">Status: {project.status}</p>
          </div>
        </div>
        <Link className="btn" href="/admin/projects">
          Back to list
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>Edit project</h2>
        </header>
        <ProjectForm p={project} mobileUsers={mobileUsers} />
      </section>
    </>
  );
}
