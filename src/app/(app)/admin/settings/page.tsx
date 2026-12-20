import Link from "next/link";
import { db, t } from "@/db";
import { requireUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { saveAccountDetails, saveEmployeeSettings, saveGeneralSettings } from "./actions";

export const metadata = { title: "System Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; ok?: string; err?: string }>;
}) {
  await requireUser("setup.system");
  const sp = await searchParams;
  const tab = sp.tab === "account" || sp.tab === "employees" ? sp.tab : "general";
  const [org] = await db.select().from(t.organisation).limit(1);
  const cfg = org?.settings ?? {};

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">Admin</div>
          <h1>System Settings</h1>
        </div>
      </div>

      <Flash {...sp} />

      <div style={{ display: "grid", gridTemplateColumns: "220px minmax(0, 1fr)", gap: 20, alignItems: "start" }}>
        {/* Left tabs */}
        <aside className="panel" style={{ padding: 0, overflow: "hidden" }}>
          <div className="stack" style={{ gap: 0 }}>
            {[
              { id: "general", label: "General Settings" },
              { id: "account", label: "Account Details" },
              { id: "employees", label: "Employees" },
            ].map((item, idx) => (
              <Link
                key={item.id}
                href={`/admin/settings?tab=${item.id}`}
                style={{
                  padding: "11px 14px",
                  borderTop: idx > 0 ? "1px solid var(--line)" : undefined,
                  background: tab === item.id ? "var(--surface-2)" : "transparent",
                  fontWeight: tab === item.id ? 600 : 400,
                  color: "var(--ink)",
                  textDecoration: "none",
                }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </aside>

        {/* Tab content */}
        <section className="panel">
          {tab === "general" && (
            <form action={saveGeneralSettings} className="form">
              <label className="field">
                Time Zone
                <select name="timezone" defaultValue={org?.timezone ?? "Australia/Brisbane"}>
                  <option value="Australia/Brisbane">+10:00 Brisbane</option>
                  <option value="Australia/Sydney">+10:00 Canberra, Melbourne, Sydney</option>
                  <option value="Australia/Adelaide">+09:30 Adelaide</option>
                  <option value="Australia/Perth">+08:00 Perth</option>
                  <option value="Pacific/Auckland">+12:00 Auckland, Wellington</option>
                  <option value="UTC">UTC</option>
                </select>
              </label>

              <label className="field">
                Enforce GPS
                <select name="enforceGps" defaultValue={cfg.enforceGps ?? "always"}>
                  <option value="always">Always, if possible</option>
                  <option value="never">Do not get a location</option>
                </select>
              </label>

              <label className="field">
                Last Day of Week
                <select name="weekStart" defaultValue={String(org?.weekStart ?? 1)}>
                  <option value="1">Sunday</option>
                  <option value="0">Saturday</option>
                  <option value="2">Monday</option>
                </select>
              </label>

              <label className="field">
                Currency Symbol
                <select name="currency" defaultValue={org?.currency ?? "AUD"}>
                  <option value="AUD">$ - Dollar</option>
                  <option value="GBP">£ - Pound</option>
                  <option value="EUR">€ - Euro</option>
                </select>
              </label>

              <label className="field">
                Name Format
                <select name="nameFormat" defaultValue={cfg.nameFormat ?? "first_last"}>
                  <option value="first_last">John Smith</option>
                  <option value="last_first">Smith, John</option>
                </select>
              </label>

              <div className="form-actions">
                <Link className="btn" href="/admin/settings?tab=general">
                  Cancel
                </Link>
                <button className="btn primary" type="submit">
                  Save
                </button>
              </div>
            </form>
          )}

          {tab === "account" && (
            <form action={saveAccountDetails} className="form">
              <label className="field">
                Business Name
                <input name="businessName" defaultValue={org?.tradingName ?? org?.name ?? ""} required />
              </label>
              <label className="field">
                Address Line 1
                <input name="addressLine1" defaultValue={cfg.addressLine1 ?? ""} placeholder="Address Line 1" />
              </label>
              <label className="field">
                Address Line 2
                <input name="addressLine2" defaultValue={cfg.addressLine2 ?? ""} placeholder="Address Line 2" />
              </label>
              <label className="field">
                Suburb / City
                <input name="suburb" defaultValue={cfg.suburb ?? ""} placeholder="Suburb / City" />
              </label>
              <label className="field">
                State / Region
                <input name="state" defaultValue={cfg.state ?? ""} placeholder="State / Region" />
              </label>
              <label className="field">
                Zip / Postcode
                <input name="postcode" defaultValue={cfg.postcode ?? ""} placeholder="Zip / Postcode" />
              </label>
              <label className="field">
                Country
                <select name="country" defaultValue={cfg.country ?? "Australia"}>
                  <option value="Australia">Australia</option>
                  <option value="New Zealand">New Zealand</option>
                  <option value="United States">United States</option>
                  <option value="United Kingdom">United Kingdom</option>
                </select>
              </label>
              <div className="form-actions">
                <Link className="btn" href="/admin/settings?tab=account">
                  Cancel
                </Link>
                <button className="btn primary" type="submit">
                  Save
                </button>
              </div>
            </form>
          )}

          {tab === "employees" && (
            <form action={saveEmployeeSettings} className="form">
              <label className="field">
                Default Photo <span className="muted small">(optional)</span>
                <span className="hint">Maximum file size: 10MB</span>
                <input name="defaultPhoto" type="file" accept="image/jpeg,image/png,image/webp" />
                {cfg.defaultPhotoKey && (
                  <span className="row small muted" style={{ marginTop: 8, gap: 10 }}>
                    <img
                      src={`/api/v1/photos/${cfg.defaultPhotoKey}`}
                      alt="Default employee photo"
                      style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 8, border: "1px solid var(--line)" }}
                    />
                    Current default photo
                  </span>
                )}
              </label>
              <div className="form-actions">
                <Link className="btn" href="/admin/settings?tab=employees">
                  Cancel
                </Link>
                <button className="btn primary" type="submit">
                  Save
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
