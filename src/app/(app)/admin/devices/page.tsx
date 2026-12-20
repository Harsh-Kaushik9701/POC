import Link from "next/link";
import { desc, ilike, isNull, or } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Devices" };
export const dynamic = "force-dynamic";

export default async function AdminDevicesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; q?: string; type?: string }>;
}) {
  await requireUser("setup.system");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const typeFilter = sp.type === "kiosk" || sp.type === "mobile" ? sp.type : "all";

  const [kioskDevices, mobileUsers] = await Promise.all([
    typeFilter === "mobile"
      ? Promise.resolve([])
      : db
          .select()
          .from(t.devices)
          .where(q ? ilike(t.devices.name, `%${q}%`) : isNull(t.devices.revokedAt))
          .orderBy(desc(t.devices.createdAt)),
    typeFilter === "kiosk"
      ? Promise.resolve([])
      : db
          .select()
          .from(t.mobileUsers)
          .where(q ? or(ilike(t.mobileUsers.name, `%${q}%`), ilike(t.mobileUsers.email, `%${q}%`)) : undefined)
          .orderBy(desc(t.mobileUsers.createdAt)),
  ]);

  const cards = [
    ...kioskDevices.map((d) => ({
      id: d.id,
      title: d.name,
      subtitle: d.kind === "kiosk" ? "TimeTablet" : d.kind,
      href: "/setup/devices",
      icon: "kiosk" as const,
      active: !d.revokedAt,
    })),
    ...mobileUsers.map((m) => ({
      id: m.id,
      title: m.name,
      subtitle: m.email,
      href: `/admin/devices/${m.id}`,
      icon: "device" as const,
      active: m.active,
    })),
  ];

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">Admin</div>
          <h1>Devices for checking-in staff ID&apos;s</h1>
          <p className="sub">Mobile users and check-in devices ({cards.length}).</p>
        </div>
        <Link className="btn primary" href="/admin/devices/new">
          Add Device
        </Link>
      </div>

      <Flash {...sp} />

      <form method="get" className="panel row" style={{ padding: "12px 14px", gap: 10, alignItems: "end" }}>
        <label className="field" style={{ flex: "0 1 180px" }}>
          Filter
          <select name="type" defaultValue={typeFilter}>
            <option value="all">All devices</option>
            <option value="mobile">Mobile Users</option>
            <option value="kiosk">TimeTablets / Kiosks</option>
          </select>
        </label>
        <label className="field" style={{ flex: "1 1 220px" }}>
          Find
          <input name="q" defaultValue={q} placeholder="Find by name or email…" />
        </label>
        <button className="btn" type="submit">
          Apply
        </button>
        {(q || typeFilter !== "all") && (
          <Link className="btn" href="/admin/devices">
            Clear
          </Link>
        )}
      </form>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
          gap: 14,
        }}
      >
        {cards.map((c) => (
          <Link
            key={`${c.icon}-${c.id}`}
            href={c.href}
            className="panel"
            style={{
              padding: 16,
              display: "grid",
              gap: 10,
              justifyItems: "center",
              textAlign: "center",
              textDecoration: "none",
              color: "inherit",
              opacity: c.active ? 1 : 0.55,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "var(--surface-2)",
                display: "grid",
                placeItems: "center",
                color: "var(--brand)",
              }}
            >
              <Icon name={c.icon} size={22} />
            </div>
            <div style={{ minWidth: 0, width: "100%" }}>
              <div style={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {c.title}
              </div>
              <div className="small muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {c.subtitle}
              </div>
            </div>
          </Link>
        ))}

        <Link
          href="/admin/devices/new"
          className="panel"
          style={{
            padding: 16,
            display: "grid",
            gap: 8,
            placeItems: "center",
            textAlign: "center",
            textDecoration: "none",
            color: "var(--muted)",
            borderStyle: "dashed",
          }}
        >
          <span style={{ fontSize: 24, lineHeight: 1 }}>+</span>
          <span className="small">Add Mobile User</span>
        </Link>
      </div>
    </>
  );
}
