"use client";

export function ExportButtons({ q, dept, status }: { q: string; dept: string; status: string }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (dept) params.set("dept", dept);
  if (status && status !== "all") params.set("status", status);
  const qs = params.toString();
  const suffix = qs ? `&${qs}` : "";

  return (
    <div className="row" style={{ gap: 8, alignItems: "center" }}>
      <a className="btn" href={`/api/v1/exports/employees?format=pdf${suffix}`}>
        Export PDF
      </a>
      <a className="btn" href={`/api/v1/exports/employees?format=csv${suffix}`}>
        Export Excel
      </a>
    </div>
  );
}
