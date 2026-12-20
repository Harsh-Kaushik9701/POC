"use client";
import Link from "next/link";
import { useState } from "react";
import { EmployeeQrButton } from "../employees/EmployeeQrButton";
import { bulkDeleteActivities, toggleActivityActive } from "./actions";

export type ActivityRow = {
  id: string;
  code: string;
  name: string;
  active: boolean;
};

export function ActivitiesDirectory({
  rows,
  q,
  currentPage,
  totalPages,
  totalFiltered,
}: {
  rows: ActivityRow[];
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

  const exportQs = q ? `q=${encodeURIComponent(q)}` : "";

  function pageHref(page: number) {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `/admin/activities?${qs}` : "/admin/activities";
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "180px minmax(0, 1fr)", gap: 20, alignItems: "start" }}>
      {/* Left action sidebar */}
      <aside className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div className="stack" style={{ gap: 0 }}>
          <Link
            href="/admin/activities/new"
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
            <span>Print</span>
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
          <form
            action={bulkDeleteActivities}
            onSubmit={(e) => {
              if (!selected.length) {
                e.preventDefault();
                return;
              }
              if (!window.confirm(`Delete ${selected.length} selected activity(s)?`)) {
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
          <h1>Activities</h1>
          <form method="get" className="row" style={{ gap: 6 }}>
            <input name="q" defaultValue={q} placeholder="Find" aria-label="Find activity" style={{ width: 220 }} />
            {q && (
              <Link className="btn sm" href="/admin/activities">
                Clear
              </Link>
            )}
          </form>
        </div>

        <div className="tbl">
          <table>
            <thead>
              <tr>
                <th style={{ width: 38 }} />
                <th>#</th>
                <th>NAME</th>
                <th>STATE</th>
                <th>QR</th>
                <th style={{ width: 70 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.includes(r.id)}
                      onChange={() => toggleOne(r.id)}
                      aria-label={`Select ${r.name}`}
                    />
                  </td>
                  <td className="mono">{r.code}</td>
                  <td>
                    <b>{r.name}</b>
                  </td>
                  <td>
                    <form action={toggleActivityActive}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="active" value={r.active ? "0" : "1"} />
                      <button
                        type="submit"
                        className={`pill ${r.active ? "ok" : "mute"}`}
                        style={{ border: 0, cursor: "pointer" }}
                        title="Toggle activity state"
                      >
                        {r.active ? "ON" : "OFF"}
                      </button>
                    </form>
                  </td>
                  <td>
                    <EmployeeQrButton uuid={r.id} code={r.code} name={r.name} />
                  </td>
                  <td>
                    <Link className="small" href={`/admin/activities/${r.id}`}>
                      EDIT
                    </Link>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={6} className="muted">
                    No activities found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <span className="small muted">
              Page {currentPage} of {totalPages} ({totalFiltered} activities)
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
          aria-label="Print Activity Cards"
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
              <h3>Print Activity Cards</h3>
              <button type="button" className="btn sm" onClick={() => setPrintOpen(false)}>
                Close
              </button>
            </div>
            {[
              { fmt: "letter", title: "US LETTER", sub: "Eight cards per page" },
              { fmt: "a4", title: "A4 Sheet", sub: "Eight cards per page" },
              { fmt: "a3", title: "A3 Sheet", sub: "Eighteen cards per page" },
              { fmt: "cr80", title: "Card printer", sub: "One card per CR80 card" },
            ].map((opt, idx) => (
              <a
                key={opt.fmt}
                href={`/api/v1/exports/activity-cards?format=${opt.fmt}${exportQs ? `&${exportQs}` : ""}`}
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
