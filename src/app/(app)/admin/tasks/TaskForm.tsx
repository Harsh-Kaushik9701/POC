"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { saveAdminTask, type TaskFormState } from "./actions";

type ProjectOpt = { id: string; code: string; name: string };
type TaskProp = {
  id: string;
  code: string;
  name: string;
  projectId: string;
  description: string | null;
  status: string;
};

export function TaskForm({ tk, projects }: { tk?: TaskProp; projects: ProjectOpt[] }) {
  const [state, action, pending] = useActionState<TaskFormState, FormData>(saveAdminTask, null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <form action={action} className="form">
      {tk && <input type="hidden" name="id" value={tk.id} />}
      {state?.error && (
        <div className="flash err wide" role="alert" style={{ margin: 0 }}>
          {state.error}
        </div>
      )}

      <label className="field">
        Name *
        <input name="name" defaultValue={tk?.name ?? ""} required placeholder="i.e. Workshop 1" />
      </label>

      <label className="field">
        Unique Job ID <span className="muted small">(optional)</span>
        <input name="code" defaultValue={tk?.code ?? ""} placeholder="i.e. W-1234" />
      </label>

      <label className="field wide">
        Description <span className="muted small">(optional)</span>
        <input name="description" defaultValue={tk?.description ?? ""} placeholder="i.e. Behind the old packing shed" />
      </label>

      {projects.length > 0 && (
        <label className="field">
          Project <span className="muted small">(optional)</span>
          <select name="projectId" defaultValue={tk?.projectId ?? ""}>
            <option value="">Default</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {tk && (
        <label className="field">
          Status
          <select name="status" defaultValue={tk.status}>
            <option value="ready">Active</option>
            <option value="done">Archived</option>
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
        <Link className="btn" href="/admin/tasks">
          Cancel
        </Link>
      </div>
    </form>
  );
}
