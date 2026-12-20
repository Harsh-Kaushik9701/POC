import Link from "next/link";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { ProjectForm } from "../ProjectForm";

export const metadata = { title: "New project" };
export const dynamic = "force-dynamic";

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireUser("setup.jobs");
  const sp = await searchParams;
  const mobileUsers = await db.select({ id: t.mobileUsers.id, email: t.mobileUsers.email, name: t.mobileUsers.name }).from(t.mobileUsers).orderBy(t.mobileUsers.email);

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">
            <Link href="/admin/projects">Admin / Projects</Link>
          </div>
          <h1>New project</h1>
          <p className="sub">Create a new project or job record.</p>
        </div>
        <Link className="btn" href="/admin/projects">
          Back to list
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>Project details</h2>
        </header>
        <ProjectForm mobileUsers={mobileUsers} />
      </section>
    </>
  );
}
