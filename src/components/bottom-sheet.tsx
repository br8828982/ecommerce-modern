"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { animate, motion, useDragControls, useMotionValue, useReducedMotion } from "framer-motion";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Modern bottom sheet (vaul-style) on Framer Motion.
 *
 * - Slides up from the bottom, centred with a max width on larger screens.
 * - Drag down from the handle/header: past the distance/velocity threshold
 *   it closes, otherwise it springs back. Dragging is handle-only
 *   (dragListener=false) so scrollable content inside still scrolls.
 * - Backdrop tap, × button and Escape close it; focus is trapped inside
 *   while open and returned to the opener on close; body scroll locks.
 * - Transform-only animation (GPU friendly, no blur) and
 *   prefers-reduced-motion collapses it to an instant/fade change.
 *
 * First-open smoothness: the sheet stays MOUNTED while closed —
 * translated 100% down, visibility:hidden, inert — instead of being
 * created on first open. Mounting the portal + content + cart images
 * in the same frame the spring starts is what made the first open
 * fast/glitchy on a real phone while later opens (warm layers,
 * decoded images, JIT) were smooth. Keeping it mounted means layout,
 * paint layers and image decode are already done before the first
 * open, so open #1 animates exactly like open #2. (Radix Dialog
 * can't do this: with forceMount content it aria-hides the rest of
 * the page even while closed, hence the small custom implementation.)
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const controls = useDragControls();
  const y = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = React.useState(false);
  // True while the close animation is still running, so the sheet
  // stays visible until it has fully slid away.
  const [closing, setClosing] = React.useState(false);
  const present = open || closing;
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const openerRef = React.useRef<Element | null>(null);
  const uid = React.useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;

  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);

  React.useEffect(() => setMounted(true), []);

  // Flip `closing` in the same render that `open` goes false, so
  // visibility never blinks off for a frame before the slide-away.
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setClosing(!open);
  }

  // Scroll lock + Escape + focus management while open.
  React.useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      // A dropdown (e.g. filter Select) open inside the sheet gets
      // Escape first; the sheet closes on the next press.
      if (e.key === "Escape" && !document.querySelector('[data-slot="select-content"]')) close();
    };
    document.addEventListener("keydown", onKey);
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus({ preventScroll: true });
    };
  }, [open, close]);

  // Keep Tab focus inside the sheet while it is open.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !sheetRef.current) return;
    const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!mounted) return null;

  const spring = reduceMotion
    ? { duration: 0 }
    : // Springy open with a slight overshoot/settle (native sheet feel)
      { type: "spring" as const, damping: 29, stiffness: 380, mass: 0.9 };

  return createPortal(
    <>
      <motion.div
        aria-hidden
        className="fixed inset-0 z-50 bg-black/50"
        style={{ pointerEvents: open ? "auto" : "none", visibility: present ? "visible" : "hidden" }}
        initial={false}
        animate={{ opacity: open ? 1 : 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        onClick={close}
      />
      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
        data-slot="bottom-sheet"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl bg-background shadow-xl outline-none will-change-transform transform-gpu",
          className,
        )}
        style={{
          y,
          pointerEvents: open ? "auto" : "none",
          visibility: present ? "visible" : "hidden",
        }}
        initial={{ y: "100%" }}
        animate={{ y: open ? 0 : "100%" }}
        transition={spring}
        onAnimationComplete={() => {
          if (!open) setClosing(false);
        }}
        onKeyDown={onKeyDown}
        drag="y"
        dragListener={false}
        dragControls={controls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 1 }}
        onDragEnd={(_, info) => {
          // Velocity-aware snap: a flick closes even from a short
          // drag; a slow drag must pass the distance threshold;
          // otherwise it magnetically springs back with overshoot.
          if (info.offset.y > 110 || info.velocity.y > 380) {
            close();
          } else {
            animate(y, 0, {
              type: "spring",
              damping: 26,
              stiffness: 520,
              mass: 0.9,
              velocity: info.velocity.y,
            });
          }
        }}
      >
        {/* Drag handle + header: the only drag surface */}
        <div
          className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing"
          onPointerDown={(e) => controls.start(e)}
        >
          <div className="flex justify-center pt-2.5 pb-1" aria-hidden>
            <div className="h-1.5 w-11 rounded-full bg-muted-foreground/30" />
          </div>
          <div className="relative flex items-center border-b px-4 pt-1 pb-3">
            <h2 id={titleId} className="text-base font-semibold">
              {title}
            </h2>
            <p id={descId} className="sr-only">
              {description ?? "Drag down or tap outside to close."}
            </p>
            <button
              type="button"
              className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full opacity-70 transition hover:opacity-100 active:bg-muted motion-safe:active:scale-90 focus:ring-2 focus:outline-hidden"
              aria-label="Close"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={close}
            >
              <XIcon className="size-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>

        {footer ? (
          <div className="shrink-0 border-t px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : (
          <div className="shrink-0 pb-[env(safe-area-inset-bottom)]" />
        )}
      </motion.div>
    </>,
    document.body,
  );
}
