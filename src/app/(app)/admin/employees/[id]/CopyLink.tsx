"use client";
import { useState } from "react";

export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}${path}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="row" style={{ gap: 8, marginTop: 8, alignItems: "center" }}>
      <code className="small" style={{ wordBreak: "break-all" }}>
        {path}
      </code>
      <button type="button" className="btn sm" onClick={copy}>
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}
