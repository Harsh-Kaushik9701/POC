"use client";
import { useActionState, useState } from "react";
import { adminLogin, type AdminLoginState } from "./actions";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<AdminLoginState, FormData>(adminLogin, null);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="stack" style={{ gap: 14 }}>
      {state?.error && (
        <div className="flash err" role="alert" style={{ margin: 0 }}>
          {state.error}
        </div>
      )}
      <label className="field">
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="admin@akaal.example.com.au"
        />
      </label>
      <label className="field">
        Password
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Enter password"
            style={{ flex: 1 }}
          />
          <button
            type="button"
            className="btn sm"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </label>
      <button className="btn primary" type="submit" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
