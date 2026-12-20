"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function EmployeeQrButton({
  uuid,
  code,
  name,
}: {
  uuid: string;
  code: string;
  name: string;
}) {
  const [miniSrc, setMiniSrc] = useState<string>("");
  const [bigSrc, setBigSrc] = useState<string>("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(uuid, { width: 64, margin: 1 }).then((url) => {
      if (active) setMiniSrc(url);
    });
    return () => {
      active = false;
    };
  }, [uuid]);

  useEffect(() => {
    if (!open || bigSrc) return;
    let active = true;
    QRCode.toDataURL(uuid, { width: 280, margin: 2 }).then((url) => {
      if (active) setBigSrc(url);
    });
    return () => {
      active = false;
    };
  }, [open, bigSrc, uuid]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`Show QR for ${name}`}
        aria-label={`Show QR code for ${name}`}
        style={{
          background: "#fff",
          border: "1px solid var(--line)",
          borderRadius: 4,
          padding: 2,
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {miniSrc ? (
          <img src={miniSrc} alt={`QR ${code}`} width={28} height={28} style={{ display: "block" }} />
        ) : (
          <span className="mono small" style={{ width: 28, height: 28, lineHeight: "28px", textAlign: "center" }}>
            QR
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QR code for ${name}`}
          onClick={() => setOpen(false)}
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
            style={{
              width: "min(360px, 100%)",
              padding: 20,
              display: "grid",
              gap: 14,
              justifyItems: "center",
              textAlign: "center",
            }}
          >
            <div>
              <div className="eyebrow">{code}</div>
              <h2 style={{ marginTop: 2 }}>{name}</h2>
            </div>
            <div style={{ background: "#fff", padding: 12, borderRadius: "var(--r)", border: "1px solid var(--line)" }}>
              {bigSrc ? (
                <img src={bigSrc} alt={`QR code for ${name}`} width={240} height={240} style={{ display: "block" }} />
              ) : (
                <div style={{ width: 240, height: 240, display: "grid", placeItems: "center" }}>Generating…</div>
              )}
            </div>
            <button type="button" className="btn primary" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
