"use client";
import { toggleEmployeeActive } from "./actions";

export function ToggleActiveButton({
  employeeId,
  employeeName,
  active,
}: {
  employeeId: string;
  employeeName: string;
  active: boolean;
}) {
  return (
    <form
      action={toggleEmployeeActive}
      onSubmit={(e) => {
        const msg = active
          ? `Deactivate ${employeeName}? Their record will be preserved as inactive.`
          : `Activate ${employeeName}?`;
        if (!window.confirm(msg)) e.preventDefault();
      }}
    >
      <input type="hidden" name="employeeId" value={employeeId} />
      <input type="hidden" name="active" value={active ? "0" : "1"} />
      <button type="submit" className={`btn sm ${active ? "danger" : ""}`}>
        {active ? "Deactivate" : "Activate"}
      </button>
    </form>
  );
}
