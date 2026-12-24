"use client";
import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Start the top progress bar from programmatic navigation (router.push). */
export function startNavProgress() {
  window.dispatchEvent(new Event("nav-progress:start"));
}

/**
 * Slim top progress bar (YouTube/Flipkart style) for App Router.
 *
 * Starts the instant an internal link is tapped (capture-phase click
 * listener, before Next even begins the transition) or when code calls
 * startNavProgress() before router.push. Trickles toward 90% while the
 * new route loads, then completes and fades when pathname/searchParams
 * actually change. Transform-only (scaleX), driven via ref so it never
 * re-renders the tree. A safety timeout completes it if a navigation
 * is cancelled, so it can never stick.
 */
function NavProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const barRef = React.useRef<HTMLDivElement>(null);
  const state = React.useRef({ running: false, value: 0, timer: 0, safety: 0 });
  const firstRender = React.useRef(true);

  const paint = React.useCallback((v: number, opacity: number) => {
    const el = barRef.current;
    if (!el) return;
    el.style.transform = `scaleX(${v})`;
    el.style.opacity = String(opacity);
  }, []);

  const complete = React.useCallback(() => {
    const s = state.current;
    if (!s.running) return;
    s.running = false;
    window.clearInterval(s.timer);
    window.clearTimeout(s.safety);
    paint(1, 1);
    window.setTimeout(() => paint(0, 0), 220);
  }, [paint]);

  const start = React.useCallback(() => {
    const s = state.current;
    if (s.running) return;
    s.running = true;
    s.value = 0.08;
    paint(s.value, 1);
    window.clearInterval(s.timer);
    s.timer = window.setInterval(() => {
      // Trickle: fast at first, easing toward 90% — never reaches it.
      s.value += (0.9 - s.value) * 0.12;
      paint(s.value, 1);
    }, 180);
    window.clearTimeout(s.safety);
    s.safety = window.setTimeout(complete, 8000);
  }, [paint, complete]);

  // Complete when the route actually changes.
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    complete();
  }, [pathname, searchParams, complete]);

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("nav-progress:start", start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("nav-progress:start", start);
    };
  }, [start]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]">
      <div
        ref={barRef}
        data-slot="nav-progress"
        className="h-full w-full origin-left bg-primary shadow-[0_0_8px_var(--primary)] will-change-transform"
        style={{ transform: "scaleX(0)", opacity: 0, transition: "transform 180ms ease-out, opacity 200ms ease-out" }}
      />
    </div>
  );
}

export function NavProgress() {
  return (
    <React.Suspense fallback={null}>
      <NavProgressInner />
    </React.Suspense>
  );
}
