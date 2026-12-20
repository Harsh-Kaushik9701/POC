import Link from "next/link";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { MobileUserForm } from "../MobileUserForm";

export const metadata = { title: "Add Mobile User" };
export const dynamic = "force-dynamic";

export default async function NewDevicePage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireUser("setup.system");
  const sp = await searchParams;

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">
            <Link href="/admin/devices">Admin / Devices</Link>
          </div>
          <h1>Add Mobile User</h1>
          <p className="sub">Mobile users for check-in apps cannot access this web portal.</p>
        </div>
        <Link className="btn" href="/admin/devices">
          Back to devices
        </Link>
      </div>
      <Flash {...sp} />
      <section className="panel">
        <header>
          <h2>User details</h2>
        </header>
        <MobileUserForm />
      </section>
    </>
  );
}
