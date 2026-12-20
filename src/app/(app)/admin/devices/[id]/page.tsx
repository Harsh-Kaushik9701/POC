import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { MobileUserForm } from "../MobileUserForm";
import { deleteMobileUser } from "../actions";

export const metadata = { title: "Edit Mobile User" };
export const dynamic = "force-dynamic";

export default async function EditDevicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  await requireUser("setup.system");
  const { id } = await params;
  const sp = await searchParams;

  const [mu] = await db.select().from(t.mobileUsers).where(eq(t.mobileUsers.id, id)).limit(1);
  if (!mu) notFound();

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">
            <Link href="/admin/devices">Admin / Devices</Link>
          </div>
          <h1>{mu.name}</h1>
          <p className="sub">{mu.email} · {mu.active ? "Active" : "Inactive"}</p>
        </div>
        <form action={deleteMobileUser}>
          <input type="hidden" name="id" value={mu.id} />
          <button className="btn danger" type="submit">
            Delete user
          </button>
        </form>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>User details</h2>
        </header>
        <MobileUserForm u={mu} />
      </section>
    </>
  );
}
