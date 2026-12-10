"use client";
import { useActionState, useState } from "react";
import { emailLogin, type EmailLoginState } from "./actions";

export function EmailLoginForm() {
  const [state, action, pending] = useActionState<EmailLoginState, FormData>(emailLogin, null);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="stack" style={{ gap: 12 }}>
      {state?.error && (
        <div className="flash err" role="alert" style={{ margin: 0 }}>
          {state.error}
        </div>
      )}
      <label className="field">
        Email address
        <input name="email" type="email" autoComplete="email" required placeholder="you@akaal.example.com.au" />
      </label>
      <label className="field">
        Password
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <input name="password" type={show ? "text" : "password"} autoComplete="current-password" required style={{ flex: 1 }} />
          <button type="button" className="btn sm" onClick={() => setShow((v) => !v)}>
            {show ? "Hide" : "Show"}
          </button>
        </div>
      </label>
      <button className="btn primary" type="submit" disabled={pending}>
        {pending ? "Logging in…" : "Log in with email"}
      </button>
    </form>
  );
}
