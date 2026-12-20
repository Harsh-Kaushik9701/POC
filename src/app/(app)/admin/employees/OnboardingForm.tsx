"use client";
import { useActionState, useState } from "react";
import { onboardEmployee, type OnboardingState } from "./actions";

type Dept = { id: string; name: string };
type ActivityRateRow = { amountType: string; unit: "hourly" | "instance"; dollars: string };
type EmployeeProp = {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  departmentId: string | null;
  trade: string;
  employmentType: string;
  startDate: string | null;
  payRateCents: number;
  activityRateType: string | null;
  activityRateUnit: string | null;
  activityRateCents: number | null;
  photoKey: string | null;
  active: boolean;
};

export function OnboardingForm({
  e,
  defaultCode,
  depts,
  acts,
  showRates,
  initialActivityRates,
}: {
  e?: EmployeeProp;
  defaultCode?: string;
  depts: Dept[];
  acts: { code: string; name: string }[];
  showRates: boolean;
  initialActivityRates?: { amountType: string; unit: string; rateCents: number }[];
}) {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(onboardEmployee, null);
  const [clientErr, setClientErr] = useState<string | null>(null);

  const [activityRates, setActivityRates] = useState<ActivityRateRow[]>(() => {
    if (initialActivityRates && initialActivityRates.length > 0) {
      return initialActivityRates.map((r) => ({
        amountType: r.amountType,
        unit: r.unit === "instance" ? "instance" : "hourly",
        dollars: (r.rateCents / 100).toFixed(2),
      }));
    }
    if (e?.activityRateType || e?.activityRateCents != null) {
      return [
        {
          amountType: e.activityRateType ?? "",
          unit: e.activityRateUnit === "instance" ? "instance" : "hourly",
          dollars: e.activityRateCents != null ? (e.activityRateCents / 100).toFixed(2) : "",
        },
      ];
    }
    return [{ amountType: "", unit: "hourly", dollars: "" }];
  });

  const lastRow = activityRates[activityRates.length - 1];
  const canAddActivityRate =
    Boolean(lastRow) &&
    lastRow.amountType.trim() !== "" &&
    lastRow.dollars.trim() !== "" &&
    !Number.isNaN(Number(lastRow.dollars)) &&
    Number(lastRow.dollars) >= 0;

  function updateRate(idx: number, patch: Partial<ActivityRateRow>) {
    setActivityRates((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function addRateRow() {
    if (!canAddActivityRate) return;
    setActivityRates((prev) => [...prev, { amountType: "", unit: "hourly", dollars: "" }]);
  }

  function removeRateRow(idx: number) {
    setActivityRates((prev) => (prev.length <= 1 ? [{ amountType: "", unit: "hourly", dollars: "" }] : prev.filter((_, i) => i !== idx)));
  }

  const fullName = e ? [e.firstName, e.lastName].filter(Boolean).join(" ") : "";

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    setClientErr(null);
    const fd = new FormData(ev.currentTarget);
    const name = String(fd.get("fullName") ?? "").trim();
    const code = String(fd.get("code") ?? "").trim();

    if (!name) {
      ev.preventDefault();
      setClientErr("Full name is required.");
      return;
    }
    if (!code) {
      ev.preventDefault();
      setClientErr("Employee / Payroll ID is required.");
    }
  }

  const errorMsg = clientErr || state?.error;

  return (
    <form action={action} onSubmit={onSubmit} className="form">
      {e && <input type="hidden" name="id" value={e.id} />}
      {errorMsg && (
        <div className="flash err wide" role="alert" style={{ margin: 0 }}>
          {errorMsg}
        </div>
      )}

      <label className="field">
        Full name *
        <input name="fullName" defaultValue={fullName} required placeholder="e.g. Alex Taylor" />
      </label>

      <label className="field">
        Employee / Payroll ID *
        <input name="code" defaultValue={e?.code ?? defaultCode ?? ""} required placeholder="e.g. E013" />
      </label>

      <label className="field">
        Email address
        <input name="email" type="email" defaultValue={e?.email ?? ""} placeholder="alex.taylor@akaal.example.com.au" />
      </label>

      <label className="field">
        Phone number
        <input name="phone" defaultValue={e?.phone ?? ""} placeholder="0400 000 000" />
      </label>

      <label className="field">
        Department
        <select name="departmentId" defaultValue={e?.departmentId ?? ""}>
          <option value="">–</option>
          {depts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Job title
        <input name="trade" defaultValue={e?.trade ?? ""} placeholder="e.g. Boilermaker" />
      </label>

      <label className="field">
        Employment type
        <select name="employmentType" defaultValue={e?.employmentType ?? "full_time"}>
          <option value="full_time">Full-time</option>
          <option value="part_time">Part-time</option>
          <option value="casual">Casual</option>
          <option value="contractor">Contractor</option>
          <option value="apprentice">Apprentice</option>
        </select>
      </label>

      <label className="field">
        Start date
        <input name="startDate" type="date" defaultValue={e?.startDate ?? ""} />
      </label>

      <label className="field">
        Employment status
        <select name="active" defaultValue={e ? (e.active ? "active" : "inactive") : "active"}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </label>

      {showRates && (
        <>
          <label className="field">
            Normal pay rate ($/hr)
            <input
              name="normalRate"
              type="number"
              step="0.01"
              min="0"
              defaultValue={e && e.payRateCents > 0 ? (e.payRateCents / 100).toFixed(2) : ""}
              placeholder="0.00"
            />
          </label>
          <fieldset
            className="wide stack"
            style={{ border: "1px solid var(--line)", borderRadius: "var(--r)", padding: "12px", margin: 0, gap: "10px" }}
          >
            <legend className="small muted" style={{ padding: "0 6px" }}>
              Activity rates (optional)
            </legend>
            <input
              type="hidden"
              name="activityRatesJson"
              value={JSON.stringify(
                activityRates.filter((r) => r.amountType.trim() !== "" || r.dollars.trim() !== ""),
              )}
            />
            <datalist id="activity-rate-types">
              {acts.map((a) => (
                <option key={a.code} value={a.name} />
              ))}
            </datalist>
            {activityRates.map((row, idx) => (
              <div key={idx} className="row" style={{ gap: "12px", alignItems: "end" }}>
                <label className="field" style={{ flex: "1 1 180px" }}>
                  Amount type
                  <input
                    list="activity-rate-types"
                    value={row.amountType}
                    onChange={(ev) => updateRate(idx, { amountType: ev.target.value })}
                    placeholder="e.g. Welding"
                  />
                </label>
                <label className="field" style={{ flex: "0 1 150px" }}>
                  Unit
                  <select
                    value={row.unit}
                    onChange={(ev) => updateRate(idx, { unit: ev.target.value === "instance" ? "instance" : "hourly" })}
                  >
                    <option value="hourly">Hourly</option>
                    <option value="instance">Instance</option>
                  </select>
                </label>
                <label className="field" style={{ flex: "0 1 140px" }}>
                  Dollars ($)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={row.dollars}
                    onChange={(ev) => updateRate(idx, { dollars: ev.target.value })}
                    placeholder="0.00"
                  />
                </label>
                <button type="button" className="btn sm" onClick={() => removeRateRow(idx)}>
                  Remove
                </button>
              </div>
            ))}
            <div>
              <button type="button" className="btn sm" onClick={addRateRow} disabled={!canAddActivityRate}>
                Add a new activity rate
              </button>
            </div>
          </fieldset>
        </>
      )}

      <label className="field wide">
        Profile photo (optional)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
        {e?.photoKey && (
          <span className="row small muted" style={{ marginTop: 6, gap: 8 }}>
            <img
              src={`/api/v1/photos/${e.photoKey}`}
              alt={fullName}
              style={{ width: 36, height: 36, objectFit: "cover", borderRadius: "var(--r)", border: "1px solid var(--line)" }}
            />
            Current photo saved
          </span>
        )}
      </label>

      <div className="wide row" style={{ gap: 10, paddingTop: 4 }}>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : e ? "Save changes" : "Save Employee"}
        </button>
      </div>
    </form>
  );
}
