import { db, t } from "@/db";
import { BRAND } from "@/lib/brand";
import { AdminLoginForm } from "./AdminLoginForm";

export const metadata = { title: "Admin login" };
export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const [org] = await db.select().from(t.organisation).limit(1);
  return (
    <main className="login-split">
      <section className="login-hero">
        <div className="mark"><i>{BRAND.shortMark}</i>{BRAND.appName}</div>
        <div className="stack" style={{ gap: 16 }}>
          <h2>Every hour on the floor, <em>accounted for.</em></h2>
          <p>Administrator sign-in for {org?.tradingName ?? BRAND.company}.</p>
        </div>
        <div className="facts">
          <span><b>Admin</b>Portal</span>
          <span><b>Staff</b>Onboarding</span>
          <span><b>AUD</b>Job costing</span>
        </div>
      </section>
      <div className="login">
        <div className="card">
          <div>
            <div className="eyebrow">Administrator</div>
            <h1>Admin log in</h1>
            <p className="muted">{org?.tradingName ?? BRAND.company}{org?.address ? ` · ${org.address}` : ""}</p>
          </div>
          <AdminLoginForm />
        </div>
      </div>
    </main>
  );
}
