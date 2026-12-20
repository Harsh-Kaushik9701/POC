import Link from "next/link";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { ActivityForm } from "../ActivityForm";

export const metadata = { title: "New activity" };
export const dynamic = "force-dynamic";

export default async function NewActivityPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireUser("setup.system");
  const sp = await searchParams;

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">
            <Link href="/admin/activities">Admin / Activities</Link>
          </div>
          <h1>New activity</h1>
          <p className="sub">An activity code (AKA cost code) gives you finer grained analytics and timesheet costings.</p>
        </div>
        <Link className="btn" href="/admin/activities">
          Back to list
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>Activity details</h2>
        </header>
        <ActivityForm />
      </section>
    </>
  );
}
