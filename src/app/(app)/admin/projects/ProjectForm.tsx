"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { saveAdminProject, type ProjectFormState } from "./actions";

type MobileUserOpt = { id: string; email: string; name: string };
type ProjectProp = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  status: string;
};

export function ProjectForm({ p, mobileUsers }: { p?: ProjectProp; mobileUsers: MobileUserOpt[] }) {
  const [state, action, pending] = useActionState<ProjectFormState, FormData>(saveAdminProject, null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <form action={action} className="form">
      {p && <input type="hidden" name="id" value={p.id} />}
      {state?.error && (
        <div className="flash err wide" role="alert" style={{ margin: 0 }}>
          {state.error}
        </div>
      )}

      <label className="field">
        Name *
        <input name="name" defaultValue={p?.name ?? ""} required placeholder="i.e. Workshop 1" />
      </label>

      <label className="field">
        Unique Job ID <span className="muted small">(optional)</span>
        <input name="code" defaultValue={p?.code ?? ""} placeholder="i.e. W-1234" />
      </label>

      <label className="field wide">
        Description <span className="muted small">(optional)</span>
        <input name="description" defaultValue={p?.description ?? ""} placeholder="i.e. Behind the old packing shed" />
      </label>

      <label className="field wide">
        Show on devices <span className="muted small">(optional)</span>
        <select name="deviceIds" multiple size={Math.min(4, Math.max(2, mobileUsers.length || 2))}>
          {mobileUsers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.email} ({m.name})
            </option>
          ))}
        </select>
      </label>

      {p && (
        <label className="field">
          Status
          <select name="status" defaultValue={p.status}>
            <option value="active">Active</option>
            <option value="closed">Archived</option>
          </select>
        </label>
      )}

      <div className="wide">
        <button type="button" className="btn sm" onClick={() => setShowAdvanced((v) => !v)}>
          {showAdvanced ? "Hide advanced settings" : "Show advanced settings"}
        </button>
      </div>

      {showAdvanced && (
        <>
          <label className="field wide">
            GPS
            <select name="gpsMode" defaultValue="0">
              <option value="0">Do not get a location</option>
              <option value="1">Get approximate location where possible</option>
            </select>
          </label>

          <label className="field wide">
            Activity Setting
            <select name="promptActivity" defaultValue="1">
              <option value="0">Do not ask user to select an activity code.</option>
              <option value="1">Ask user for an Activity code, if possible.</option>
            </select>
          </label>

          <label className="field wide">
            Ask for &apos;Units Done&apos;
            <select name="requestUnits" defaultValue="0">
              <option value="0">No</option>
              <option value="1">Yes</option>
            </select>
          </label>
        </>
      )}

      <div className="wide row" style={{ gap: 8, paddingTop: 6 }}>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <Link className="btn" href="/admin/projects">
          Cancel
        </Link>
      </div>
    </form>
  );
}
