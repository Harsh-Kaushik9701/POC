import { saveEmployee } from "../actions";

type Opt = { id: string; name: string };
export function EmployeeForm({ e, depts, acts, showRates, returnTo, errTo }: {
  e?: {
    id: string;
    code: string;
    firstName: string;
    lastName: string;
    departmentId: string | null;
    payRateCents: number;
    activityRateType: string | null;
    activityRateUnit: string | null;
    activityRateCents: number | null;
    photoKey: string | null;
    active: boolean;
  };
  depts: Opt[];
  acts: { code: string; name: string }[];
  showRates: boolean;
  returnTo?: string;
  errTo?: string;
}) {
  const fullName = e ? [e.firstName, e.lastName].filter(Boolean).join(" ") : "";
  return (
    <form action={saveEmployee} className="form">
      {e && <input type="hidden" name="id" value={e.id} />}
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      {errTo && <input type="hidden" name="errTo" value={errTo} />}
      <label className="field">
        Name *
        <input name="name" defaultValue={fullName} required placeholder="e.g. Alex Taylor" />
      </label>
      <label className="field">
        Payroll ID
        <input name="payrollId" defaultValue={e?.code ?? ""} placeholder="Auto-assigned if blank" />
      </label>
      <label className="field">
        Department
        <select name="departmentId" defaultValue={e?.departmentId ?? ""}>
          <option value="">–</option>
          {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>
      {showRates ? (
        <>
          <label className="field">
            Normal rate ($/hr)
            <input
              name="normalRate"
              type="number"
              step="0.01"
              min="0"
              defaultValue={e && e.payRateCents > 0 ? (e.payRateCents / 100).toFixed(2) : ""}
              placeholder="0.00"
            />
          </label>
          <fieldset className="wide row" style={{ border: "1px solid var(--line)", borderRadius: "var(--r)", padding: "12px", margin: 0, gap: "12px", alignItems: "end" }}>
            <legend className="small muted" style={{ padding: "0 6px" }}>Activity rate (optional)</legend>
            <label className="field" style={{ flex: "1 1 180px" }}>
              Amount type
              <input
                name="activityRateType"
                list="activity-rate-types"
                defaultValue={e?.activityRateType ?? ""}
                placeholder="e.g. Welding"
              />
              <datalist id="activity-rate-types">
                {acts.map((a) => <option key={a.code} value={a.name} />)}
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
      ) : (
        <>
          <input type="hidden" name="normalRate" value={e ? e.payRateCents / 100 : ""} />
          <input type="hidden" name="activityRateType" value={e?.activityRateType ?? ""} />
          <input type="hidden" name="activityRateUnit" value={e?.activityRateUnit ?? "hourly"} />
          <input type="hidden" name="activityRateDollars" value={e?.activityRateCents != null ? e.activityRateCents / 100 : ""} />
        </>
      )}
      <label className="field wide">
        Photo (optional)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
        {e?.photoKey && (
          <span className="row small muted" style={{ marginTop: 6, gap: 8 }}>
            <img src={`/api/v1/photos/${e.photoKey}`} alt={fullName} style={{ width: 36, height: 36, objectFit: "cover", borderRadius: "var(--r)", border: "1px solid var(--line)" }} />
            Current photo saved
          </span>
        )}
      </label>
      {e && (
        <label className="field">
          Status
          <select name="active" defaultValue={e.active ? "yes" : "no"}>
            <option value="yes">Active</option>
            <option value="no">Left / inactive</option>
          </select>
        </label>
      )}
      <div className="wide">
        <button className="btn primary">{e ? "Save" : "Add employee"}</button>
      </div>
    </form>
  );
}
