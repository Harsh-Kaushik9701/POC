"use client";
import { useActionState, useState } from "react";
import { onboardEmployee, type OnboardingState } from "./actions";

type Dept = { id: string; name: string };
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
}: {
  e?: EmployeeProp;
  defaultCode?: string;
  depts: Dept[];
  acts: { code: string; name: string }[];
  showRates: boolean;
}) {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(onboardEmployee, null);
  const [clientErr, setClientErr] = useState<string | null>(null);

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
            className="wide row"
            style={{ border: "1px solid var(--line)", borderRadius: "var(--r)", padding: "12px", margin: 0, gap: "12px", alignItems: "end" }}
          >
            <legend className="small muted" style={{ padding: "0 6px" }}>
              Activity rate (optional)
            </legend>
            <label className="field" style={{ flex: "1 1 180px" }}>
              Amount type
              <input name="activityRateType" list="activity-rate-types" defaultValue={e?.activityRateType ?? ""} placeholder="e.g. Welding" />
              <datalist id="activity-rate-types">
                {acts.map((a) => (
                  <option key={a.code} value={a.name} />
                ))}
              </datalist>
            </label>
            <label className="field" style={{ flex: "0 1 150px" }}>
              Unit
              <select name="activityRateUnit" defaultValue={e?.activityRateUnit ?? "hourly"}>
                <option value="hourly">Hourly</option>
                <option value="instance">Instance</option>
              </select>
            </label>
            <label className="field" style={{ flex: "0 1 140px" }}>
              Dollars ($)
              <input
                name="activityRateDollars"
                type="number"
                step="0.01"
                min="0"
                defaultValue={e?.activityRateCents != null ? (e.activityRateCents / 100).toFixed(2) : ""}
                placeholder="0.00"
              />
            </label>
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
