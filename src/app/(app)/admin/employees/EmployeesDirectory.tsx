"use client";
import Link from "next/link";
import { useState } from "react";
import { EmployeeQrButton } from "./EmployeeQrButton";
import { bulkDeactivateEmployees } from "./actions";

export type DirectoryRow = {
  id: string;
  code: string;
  fullName: string;
  initials: string;
  departmentName: string;
  photoKey: string | null;
  active: boolean;
};

export function EmployeesDirectory({
  rows,
  archivedCount,
  showingArchived,
  q,
  currentPage,
  totalPages,
  totalFiltered,
}: {
  rows: DirectoryRow[];
  archivedCount: number;
  showingArchived: boolean;
  q: string;
  currentPage: number;
  totalPages: number;
  totalFiltered: number;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [printOpen, setPrintOpen] = useState(false);
  const allSelected = rows.length > 0 && selected.length === rows.length;

  function toggleAll() {
    setSelected(allSelected ? [] : rows.map((r) => r.id));
  }

  function toggleOne(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const exportParams = new URLSearchParams();
  if (q) exportParams.set("q", q);
  exportParams.set("status", showingArchived ? "inactive" : "active");
  const exportQs = exportParams.toString();

  function pageHref(page: number) {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (showingArchived) sp.set("status", "inactive");
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `/admin/employees?${qs}` : "/admin/employees";
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "180px minmax(0, 1fr)", gap: 20, alignItems: "start" }}>
      {/* Left action sidebar */}
      <aside className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div className="stack" style={{ gap: 0 }}>
          <Link
            href="/admin/employees/new"
            style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)", fontWeight: 600 }}
          >
            New
          </Link>
          <button
            type="button"
            onClick={() => setPrintOpen(true)}
            style={{
              width: "100%",
              padding: "10px 14px",
              border: 0,
              borderBottom: "1px solid var(--line)",
              background: "transparent",
              textAlign: "left",
              cursor: "pointer",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>Print ID Cards</span>
            <span className="small muted">▾</span>
          </button>
          <button
            type="button"
            onClick={toggleAll}
            style={{
              padding: "10px 14px",
              border: 0,
              borderBottom: "1px solid var(--line)",
              background: "transparent",
              textAlign: "left",
              cursor: "pointer",
            }}
          >
            {allSelected ? "Unselect All" : "Select All"}
          </button>
          <Link
            href={showingArchived ? "/admin/employees" : "/admin/employees?status=inactive"}
            style={{
              padding: "10px 14px",
              borderBottom: "1px solid var(--line)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontWeight: showingArchived ? 700 : 400,
            }}
          >
            <span>{showingArchived ? "Active" : "Archived"}</span>
            <span className="pill mute">{archivedCount}</span>
          </Link>
          <form
            action={bulkDeactivateEmployees}
            onSubmit={(e) => {
              if (!selected.length) {
                e.preventDefault();
                return;
              }
              if (!window.confirm(`Archive ${selected.length} selected employee(s)?`)) {
                e.preventDefault();
              }
            }}
          >
            {selected.map((id) => (
              <input key={id} type="hidden" name="ids" value={id} />
            ))}
            <button
              type="submit"
              disabled={!selected.length}
              style={{
                width: "100%",
                padding: "10px 14px",
                border: 0,
                background: "transparent",
                textAlign: "left",
                cursor: selected.length ? "pointer" : "not-allowed",
                color: selected.length ? "var(--s-unalloc)" : "var(--muted)",
              }}
            >
              Delete{selected.length ? ` (${selected.length})` : ""}
            </button>
          </form>
        </div>
      </aside>

      {/* Main table area */}
      <div className="stack" style={{ gap: 14, minWidth: 0 }}>
        <div className="pagehead" style={{ alignItems: "center" }}>
          <h1>{showingArchived ? "Archived Employees" : "Employees"}</h1>
          <div className="row" style={{ gap: 8, alignItems: "center" }}>
            <a className="btn sm" href={`/api/v1/exports/employees?format=pdf&${exportQs}`} title="Export PDF">
              PDF
            </a>
            <a className="btn sm" href={`/api/v1/exports/employees?format=csv&${exportQs}`} title="Export Excel">
              Excel
            </a>
            <form method="get" className="row" style={{ gap: 6 }}>
              {showingArchived && <input type="hidden" name="status" value="inactive" />}
              <input
                name="q"
                defaultValue={q}
                placeholder="Find"
                aria-label="Find employee"
                style={{ width: 200 }}
              />
              {q && (
                <Link className="btn sm" href={showingArchived ? "/admin/employees?status=inactive" : "/admin/employees"}>
                  Clear
                </Link>
              )}
            </form>
          </div>
        </div>

        <div className="tbl">
          <table>
            <thead>
              <tr>
                <th style={{ width: 68 }} />
                <th>FULL NAME</th>
                <th>DEPARTMENT</th>
                <th>#</th>
                <th>QR</th>
                <th style={{ width: 70 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="row" style={{ gap: 8, flexWrap: "nowrap", alignItems: "center" }}>
                      <input
                        type="checkbox"
                        checked={selected.includes(r.id)}
                        onChange={() => toggleOne(r.id)}
                        aria-label={`Select ${r.fullName}`}
                      />
                      {r.photoKey ? (
                        <img
                          src={`/api/v1/photos/${r.photoKey}`}
                          alt=""
                          style={{ width: 30, height: 30, objectFit: "cover", borderRadius: "50%" }}
                        />
                      ) : (
                        <span
                          className="avatar"
                          style={{ width: 30, height: 30, fontSize: 11, background: "var(--nav)", color: "var(--brand)" }}
                        >
                          {r.initials}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <b>{r.fullName}</b>
                  </td>
                  <td className="small muted">{r.departmentName}</td>
                  <td className="mono">{r.code}</td>
                  <td>
                    <EmployeeQrButton uuid={r.id} code={r.code} name={r.fullName} />
                  </td>
                  <td>
                    <Link className="small" href={`/admin/employees/${r.id}`}>
                      EDIT
                    </Link>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={6} className="muted">
                    No employees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <span className="small muted">
              Page {currentPage} of {totalPages} ({totalFiltered} employees)
            </span>
            <div className="row" style={{ gap: 8 }}>
              {currentPage > 1 ? (
                <Link className="btn sm" href={pageHref(currentPage - 1)}>
                  Previous
                </Link>
              ) : (
                <span className="btn sm" style={{ opacity: 0.45, pointerEvents: "none" }}>
                  Previous
                </span>
              )}
              {currentPage < totalPages ? (
                <Link className="btn sm" href={pageHref(currentPage + 1)}>
                  Next
                </Link>
              ) : (
                <span className="btn sm" style={{ opacity: 0.45, pointerEvents: "none" }}>
                  Next
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {printOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Print ID Cards"
          onClick={() => setPrintOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(0, 0, 0, 0.6)",
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
        >
          <div
            className="panel"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(360px, 100%)", padding: 0, overflow: "hidden" }}
          >
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>Print ID Cards</h3>
              <button type="button" className="btn sm" onClick={() => setPrintOpen(false)}>
                Close
              </button>
            </div>
            {[
              { fmt: "letter", title: "US LETTER", sub: "Eight ID cards per page" },
              { fmt: "a4", title: "A4 Sheet", sub: "Eight ID cards per page" },
              { fmt: "a3", title: "A3 Sheet", sub: "Eighteen ID cards per page" },
              { fmt: "cr80", title: "Card printer", sub: "One card per CR80 card" },
            ].map((opt, idx) => (
              <a
                key={opt.fmt}
                href={`/api/v1/exports/id-cards?format=${opt.fmt}&${exportQs}`}
                onClick={() => setPrintOpen(false)}
                style={{
                  display: "block",
                  padding: "12px 16px",
                  borderTop: idx > 0 ? "1px dashed var(--line)" : undefined,
                  textDecoration: "none",
                  color: "inherit",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 16 }}>{opt.title}</div>
                <div className="small muted">{opt.sub}</div>
                <div className="small muted">(Print your own, <b>free</b>)</div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
