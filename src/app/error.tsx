"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";

/**
 * Graceful error boundary. The common real-world cause here is stale
 * JS chunks: the app was rebuilt/redeployed while a page was open, so
 * the next navigation requests chunk files that no longer exist and
 * React throws (previously the raw "Application error" screen, with
 * the nav progress bar stuck). For chunk-load errors we reload once
 * automatically (guarded so it can never loop); anything else shows
 * a friendly retry screen instead of the raw exception.
 */
function isChunkError(error: Error) {
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    `${error.name} ${error.message}`,
  );
}

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [reloading, setReloading] = React.useState(false);
  React.useEffect(() => {
    if (!isChunkError(error)) return;
    const KEY = "chunk-reload-at";
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 30_000) return; // already tried: don't loop
    sessionStorage.setItem(KEY, String(Date.now()));
    setReloading(true);
    window.location.reload();
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">{reloading ? "Updating…" : "Something went wrong"}</h1>
      <p className="text-sm text-muted-foreground">
        {reloading
          ? "A new version was deployed. Reloading to get the latest…"
          : "The page hit an unexpected error. Reloading usually fixes it."}
      </p>
      {!reloading && (
        <div className="flex gap-2">
          <Button className="min-h-11" onClick={() => window.location.reload()}>Reload page</Button>
          <Button className="min-h-11" variant="outline" onClick={reset}>Try again</Button>
        </div>
      )}
    </div>
  );
}
