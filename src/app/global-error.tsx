"use client";
import * as React from "react";

/** Last-resort boundary if the root layout itself throws (incl. stale
 *  chunks after a redeploy): reload once automatically, else a plain
 *  friendly screen — never the raw "Application error" page. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  React.useEffect(() => {
    if (!/ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module/i.test(`${error.name} ${error.message}`)) return;
    const KEY = "chunk-reload-at";
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 30_000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
    window.location.reload();
  }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, textAlign: "center" }}>
        <h1 style={{ fontSize: 20 }}>Something went wrong</h1>
        <p style={{ color: "#666" }}>Reloading usually fixes it.</p>
        <button
          onClick={() => window.location.reload()}
          style={{ minHeight: 44, padding: "0 20px", borderRadius: 10, border: 0, background: "#0f766e", color: "#fff", fontWeight: 600 }}
        >
          Reload page
        </button>
      </body>
    </html>
  );
}
