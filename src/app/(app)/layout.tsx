import { and, isNull, gte, sql, ne, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, t } from "@/db";
import { requireUser, clearSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { appNow, addDays, todayLocal } from "@/lib/time";
import { ROLE_LABEL } from "@/lib/format";
import { NavLinks, type NavItem } from "@/components/NavLinks";
import { NavShell } from "@/components/NavShell";
import { TopBar } from "@/components/TopBar";
import { BRAND } from "@/lib/brand";

async function logout() {
  "use server";
  await clearSession();
  redirect("/login");
}

/**
 * App shell, following the common enterprise pattern (SAP Fiori launchpad, Dynamics 365, NetSuite):
 * a role-based side navigation, and a top bar with search, alerts and the user menu on every page.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.alerts)
    .where(and(isNull(t.alerts.ackAt), ne(t.alerts.severity, "info"), gte(t.alerts.workDate, addDays(todayLocal(), -7))));
  const [{ idleNow }] = await db.select({ idleNow: sql<number>`count(*)::int` }).from(t.timeSegments)
    .where(and(isNull(t.timeSegments.endAt), eq(t.timeSegments.kind, "unallocated")));
  const r = user.role;

  const items: NavItem[] = [];
  if (can(r, "setup.people")) {
    items.push({ group: "Admin" });
    items.push({ href: "/admin/employees", label: "Employees", icon: "staff" });
    items.push({ href: "/admin/projects", label: "Projects", icon: "jobs" });
    items.push({ href: "/admin/tasks", label: "Tasks", icon: "jobsheet" });
    items.push({ href: "/admin/activities", label: "Activities", icon: "codes" });
    items.push({ href: "/admin/devices", label: "Devices", icon: "device" });
  }

  return (
    <div className="shell">
      <NavShell alerts={n} brand={<div className="brand"><b><i>{BRAND.shortMark}</i>{BRAND.wordmark}<small>{BRAND.product}</small></b><span>{BRAND.company} · {BRAND.siteLabel}</span></div>}>
        <NavLinks items={items} />
        {can(r, "setup.system") && (
          <div style={{ marginTop: "auto", paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
            <NavLinks items={[{ href: "/admin/settings", label: "System Settings", icon: "rules" }]} />
          </div>
        )}
      </NavShell>
      <div className="workarea">
        <TopBar user={user.name} role={ROLE_LABEL[user.role] ?? user.role} alerts={n} serverNow={appNow()} demo={!!process.env.DEMO_NOW} logout={logout} />
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
