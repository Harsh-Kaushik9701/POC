import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { ActivityForm } from "../ActivityForm";
import { EmployeeQrButton } from "../../employees/EmployeeQrButton";

export const metadata = { title: "Edit activity" };
export const dynamic = "force-dynamic";

export default async function EditActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  await requireUser("setup.system");
  const { id } = await params;
  const sp = await searchParams;

  const [act] = await db.select().from(t.activityTypes).where(eq(t.activityTypes.id, id)).limit(1);
  if (!act) notFound();

  return (
    <>
      <div className="pagehead">
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <EmployeeQrButton uuid={act.id} code={act.code} name={act.name} />
          <div>
            <div className="eyebrow">
              <Link href="/admin/activities">Admin / Activities</Link>
            </div>
            <h1>
              {act.code} · {act.name}
            </h1>
            <p className="sub">State: {act.active ? "ON" : "OFF"}</p>
          </div>
        </div>
        <Link className="btn" href="/admin/activities">
          Back to list
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>Edit activity</h2>
        </header>
        <ActivityForm a={act} />
      </section>
    </>
  );
}
