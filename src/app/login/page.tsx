import { redirect } from "next/navigation";
import { checkHealth } from "@/server/health";
import { db, t } from "@/db";
import { BRAND } from "@/lib/brand";
import { Flash } from "@/components/Flash";
import { EmailLoginForm } from "./EmailLoginForm";

export const metadata = { title: "Log in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const health = await checkHealth();
  if (!health.ok) redirect("/status");
  const sp = await searchParams;
  const [org] = await db.select().from(t.organisation).limit(1);
  return (
    <main className="login-split">
      <section className="login-hero">
        <div className="mark">
          <i>{BRAND.shortMark}</i>
          {BRAND.appName}
        </div>
        <div className="stack" style={{ gap: 16 }}>
          <h2>
            Every hour on the floor, <em>accounted for.</em>
          </h2>
          <p>Workforce management for {org?.tradingName ?? BRAND.company}.</p>
        </div>
        <div className="facts">
          <span>
            <b>Admin</b>Portal
          </span>
          <span>
            <b>Staff</b>Directory
          </span>
          <span>
            <b>AUD</b>Pay rates
          </span>
        </div>
      </section>
      <div className="login">
        <div className="card">
          <div>
            <div className="eyebrow">Sign in</div>
            <h1>Log in</h1>
            <p className="muted">
              {org?.tradingName ?? BRAND.company}
              {org?.address ? ` · ${org.address}` : ""}
            </p>
          </div>
          <Flash {...sp} />
          <EmailLoginForm />
          <p className="small muted">
            Administrators can also sign in at <a href="/admin">/admin</a>.
          </p>
        </div>
      </div>
    </main>
  );
}
