"use client";
import Link from "next/link";
import { useActionState } from "react";
import { saveAdminActivity, type ActivityFormState } from "./actions";

type ActivityProp = {
  id: string;
  code: string;
  name: string;
};

export function ActivityForm({ a }: { a?: ActivityProp }) {
  const [state, action, pending] = useActionState<ActivityFormState, FormData>(saveAdminActivity, null);

  return (
    <form action={action} className="form">
      {a && <input type="hidden" name="id" value={a.id} />}
      {state?.error && (
        <div className="flash err wide" role="alert" style={{ margin: 0 }}>
          {state.error}
        </div>
      )}

      <label className="field">
        Name *
        <input name="name" defaultValue={a?.name ?? ""} required placeholder="i.e. Pouring Concrete" />
      </label>

      <label className="field">
        Unique ID *
        <input name="code" defaultValue={a?.code ?? ""} required placeholder="i.e. PC-010" />
      </label>

      <div className="wide row" style={{ gap: 8, paddingTop: 6 }}>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <Link className="btn" href="/admin/activities">
          Cancel
        </Link>
      </div>
    </form>
  );
}
