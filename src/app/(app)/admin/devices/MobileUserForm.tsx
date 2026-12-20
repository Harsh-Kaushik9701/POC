"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { saveMobileUser, type DeviceFormState } from "./actions";

type MobileUserProp = {
  id: string;
  email: string;
  name: string;
  timezone: string;
  departmentCode: string | null;
  allowAddProjects: boolean;
  gpsMode: string;
  crewSetting: string;
  worksSetting: string;
  activitySetting: string;
  locktagRequired: boolean;
  canClockEveryoneOut: boolean;
  active: boolean;
};

const TIMEZONES = [
  { value: "Australia/Brisbane", label: "+10:00 Brisbane" },
  { value: "Australia/Sydney", label: "+10:00 Canberra, Melbourne, Sydney" },
  { value: "Australia/Adelaide", label: "+09:30 Adelaide" },
  { value: "Australia/Darwin", label: "+09:30 Darwin" },
  { value: "Australia/Perth", label: "+08:00 Perth" },
  { value: "Pacific/Auckland", label: "+12:00 Auckland, Wellington" },
  { value: "UTC", label: "UTC Coordinated Universal Time" },
];

export function MobileUserForm({ u }: { u?: MobileUserProp }) {
  const [state, action, pending] = useActionState<DeviceFormState, FormData>(saveMobileUser, null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <form action={action} className="form">
      {u && <input type="hidden" name="id" value={u.id} />}
      {state?.error && (
        <div className="flash err wide" role="alert" style={{ margin: 0 }}>
          {state.error}
        </div>
      )}

      <label className="field">
        Login Email *
        <input name="email" type="email" defaultValue={u?.email ?? ""} required placeholder="i.e. john@smith.com" />
      </label>

      <label className="field">
        {u ? "New Password (leave blank to keep)" : "Password *"}
        <input
          name="password"
          type="password"
          minLength={u ? undefined : 6}
          required={!u}
          autoComplete="new-password"
          placeholder="At least 6 characters password"
        />
      </label>

      <label className="field">
        Name *
        <input name="name" defaultValue={u?.name ?? ""} required placeholder="i.e. John Smith" />
      </label>

      <label className="field">
        Time Zone
        <select name="timezone" defaultValue={u?.timezone ?? "Australia/Brisbane"}>
          {TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Department (optional)
        <input name="departmentCode" maxLength={20} defaultValue={u?.departmentCode ?? ""} placeholder="i.e. DEPT1" />
      </label>

      {u && (
        <label className="field">
          Status
          <select name="active" defaultValue={u.active ? "true" : "false"}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      )}

      <div className="wide">
        <button
          type="button"
          className="btn sm"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          {showAdvanced ? "Hide advanced settings" : "Show advanced settings"}
        </button>
      </div>

      {showAdvanced && (
        <>
          <label className="field wide">
            Add Projects?
            <select name="allowAddProjects" defaultValue={u?.allowAddProjects ? "true" : "false"}>
              <option value="false">Cannot add projects from the mobile app</option>
              <option value="true">Can add projects from within mobile app</option>
            </select>
          </label>

          <label className="field wide">
            GPS
            <select name="gpsMode" defaultValue={u?.gpsMode ?? "global"}>
              <option value="approx">Get approximate location where possible</option>
              <option value="none">Do not get a location</option>
              <option value="global">Use global system setting</option>
            </select>
          </label>

          <label className="field wide">
            Crew Setting
            <select name="crewSetting" defaultValue={u?.crewSetting ?? "self"}>
              <option value="self">Can only see those I&apos;ve clocked in myself.</option>
              <option value="all">Can see all staff clocked in, by anyone.</option>
            </select>
          </label>

          <label className="field wide">
            Works Setting
            <select name="worksSetting" defaultValue={u?.worksSetting ?? "all"}>
              <option value="dispatched">Can only see projects dispatched to me.</option>
              <option value="all">Can see all open projects by default.</option>
            </select>
          </label>

          <label className="field wide">
            Activity Setting
            <select name="activitySetting" defaultValue={u?.activitySetting ?? "all"}>
              <option value="dispatched">Can only see activities dispatched to device, or belonging to a specific project.</option>
              <option value="all">Can see all activities by default, unless belonging to a specific project.</option>
            </select>
          </label>

          <label className="field wide">
            LockTag Setting
            <select name="locktagRequired" defaultValue={u?.locktagRequired ? "true" : "false"}>
              <option value="true">Must scan a LockTag to unlock mobile app.</option>
              <option value="false">Does not have to scan LockTag, even if account setting is on.</option>
            </select>
          </label>

          <label className="field wide">
            Clock everyone out
            <select name="canClockEveryoneOut" defaultValue={u?.canClockEveryoneOut ? "true" : "false"}>
              <option value="false">Cannot clock everyone out without scanning their tags.</option>
              <option value="true">Can access &quot;Clock Everyone Out&quot; on the mobile app.</option>
            </select>
          </label>
        </>
      )}

      <div className="wide row" style={{ gap: 8, paddingTop: 6 }}>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <Link className="btn" href="/admin/devices">
          Cancel
        </Link>
      </div>
    </form>
  );
}
