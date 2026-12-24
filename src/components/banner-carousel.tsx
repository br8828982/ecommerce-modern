"use client";
import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type Banner = {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  linkUrl?: string | null;
  categoryId?: string | null;
  category?: { id: string; name: string; slug: string } | null;
};

const AUTOPLAY_MS = 4000;
const RESUME_AFTER_MS = 6000; // autoplay stays paused this long after a swipe/tap

/**
 * Flipkart-style home banner carousel with a seamless infinite loop.
 *
 * Loop technique: the track is [clone(last), ...banners, clone(first)]
 * and `pos` indexes into it (1..count are the real slides). Advancing
 * past the last slide animates FORWARD onto clone(first) — same
 * direction as every other step — then, once the transition ends, the
 * track jumps back to the real first slide with transitions disabled.
 * The jump is invisible because both frames show the identical slide.
 * Same in reverse. No fast rewind through all slides, ever.
 *
 * Swipe: pointer events drive the track transform directly
 * (translateX(calc(-pos*100% + dragPx))), so the slide follows the
 * finger 1:1 with no competing transition. On release it snaps with
 * an eased transition; distance OR flick velocity decides the target.
 * Vertical page scroll is untouched (touch-action: pan-y, and we only
 * capture the pointer once the gesture is clearly horizontal).
 *
 * Autoplay pauses on hover/focus/drag/hidden tab and for a few seconds
 * after any interaction; no autoplay under prefers-reduced-motion.
 * Fixed aspect ratio (no CLS); next/image priority on first real
 * slide only. One banner = static; zero = renders nothing.
 */
export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const count = banners.length;
  const reduceMotion = useReducedMotion();
  const [pos, setPos] = React.useState(1); // index into cloned track
  const [dragPx, setDragPx] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [jumping, setJumping] = React.useState(false); // clone -> real, no transition
  const [hoverPaused, setHoverPaused] = React.useState(false);
  const [resumeAt, setResumeAt] = React.useState(0);

  const sectionRef = React.useRef<HTMLElement>(null);
  const gesture = React.useRef<{
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastT: number;
    velocity: number; // px/ms
    captured: boolean;
    moved: number;
  } | null>(null);
  const suppressClick = React.useRef(false);

  const realIndex = count ? (((pos - 1) % count) + count) % count : 0;

  const interacted = React.useCallback(() => setResumeAt(Date.now() + RESUME_AFTER_MS), []);

  // After landing on a clone, silently reposition to the real slide.
  const normalize = React.useCallback(() => {
    setPos((p) => {
      if (p === 0) {
        setJumping(true);
        return count;
      }
      if (p === count + 1) {
        setJumping(true);
        return 1;
      }
      return p;
    });
  }, [count]);

  React.useEffect(() => {
    if (!jumping) return;
    // Two frames with transitions off, then re-enable.
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setJumping(false)),
    );
    return () => cancelAnimationFrame(raf);
  }, [jumping]);

  // Safety net: if transitionend never fires (reduced motion, tab
  // switch mid-slide), still normalize so pos can't run away.
  React.useEffect(() => {
    if (pos !== 0 && pos !== count + 1) return;
    const id = setTimeout(normalize, reduceMotion ? 50 : 600);
    return () => clearTimeout(id);
  }, [pos, count, normalize, reduceMotion]);

  // Autoplay: always steps forward (+1), including last -> clone(first).
  React.useEffect(() => {
    if (count < 2 || reduceMotion || hoverPaused || dragging) return;
    const wait = Math.max(AUTOPLAY_MS, resumeAt - Date.now());
    const id = setTimeout(() => {
      if (!document.hidden) setPos((p) => p + 1);
    }, wait);
    return () => clearTimeout(id);
  }, [count, reduceMotion, hoverPaused, dragging, resumeAt, pos]);

  if (!count) return null;

  const slides =
    count > 1
      ? [
          { banner: banners[count - 1], real: count - 1, clone: true },
          ...banners.map((b, i) => ({ banner: b, real: i, clone: false })),
          { banner: banners[0], real: 0, clone: true },
        ]
      : banners.map((b, i) => ({ banner: b, real: i, clone: false }));

  const onPointerDown = (e: React.PointerEvent) => {
    if (count < 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
    gesture.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      velocity: 0,
      captured: false,
      moved: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.captured) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        gesture.current = null; // vertical scroll — let the page have it
        return;
      }
      if (Math.abs(dx) < 6) return;
      g.captured = true;
      setDragging(true);
      interacted();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    const now = performance.now();
    const dt = now - g.lastT;
    if (dt > 0) g.velocity = 0.7 * g.velocity + 0.3 * ((e.clientX - g.lastX) / dt);
    g.lastX = e.clientX;
    g.lastT = now;
    g.moved = Math.max(g.moved, Math.abs(dx));
    setDragPx(dx); // 1:1 with the finger, no transition while dragging
  };

  const endGesture = (e: React.PointerEvent) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || !g.captured) return;
    setDragging(false);
    setDragPx(0);
    suppressClick.current = g.moved > 8;
    const width = sectionRef.current?.clientWidth ?? 1;
    const dx = e.clientX - g.startX;
    // Flick velocity or ~18% of width decides; otherwise snap back.
    if (dx < -width * 0.18 || g.velocity < -0.45) setPos((p) => p + 1);
    else if (dx > width * 0.18 || g.velocity > 0.45) setPos((p) => p - 1);
    interacted();
  };

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Offers"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900"
      // Pause for real mouse hover / keyboard focus only — a touch tap
      // synthesises mouseenter + focus, and pausing on those would
      // stop autoplay forever after tapping a dot on a phone.
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover)").matches) setHoverPaused(true);
      }}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches(":focus-visible")) setHoverPaused(true);
      }}
      onBlur={() => setHoverPaused(false)}
    >
      <div
        data-carousel-track
        className="flex touch-pan-y will-change-transform select-none"
        style={{
          transform: `translate3d(calc(${-pos * 100}% + ${dragPx}px), 0, 0)`,
          transition:
            dragging || jumping || reduceMotion
              ? "none"
              : "transform 480ms cubic-bezier(0.32, 0.72, 0, 1)",
        }}
        onTransitionEnd={(e) => {
          if (e.propertyName === "transform") normalize();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {slides.map(({ banner: b, real, clone }, i) => (
          <Link
            key={`${b.id}-${i}`}
            href={b.linkUrl || "/products"}
            draggable={false}
            aria-roledescription="slide"
            aria-label={`${real + 1} of ${count}: ${b.title}`}
            aria-hidden={clone || undefined}
            tabIndex={clone ? -1 : undefined}
            className="relative block aspect-[2/1] w-full shrink-0 sm:aspect-[21/9]"
          >
            {b.imageUrl && (
              <Image
                src={b.imageUrl}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 1280px"
                priority={!clone && real === 0}
                loading={!clone && real === 0 ? undefined : "lazy"}
                className="pointer-events-none object-cover"
                draggable={false}
              />
            )}
            <span className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" aria-hidden />
            <span className="absolute inset-0 flex max-w-[75%] flex-col justify-center px-5 text-white sm:px-10">
              <span className="text-xl font-extrabold tracking-tight break-words sm:text-4xl">{b.title}</span>
              {b.subtitle && (
                <span className="mt-1.5 line-clamp-2 text-sm text-white/85 break-words sm:text-base">{b.subtitle}</span>
              )}
            </span>
          </Link>
        ))}
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-1.5 flex items-center justify-center">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={`Go to banner ${i + 1}`}
              aria-current={i === realIndex}
              onClick={() => {
                interacted();
                setPos(i + 1);
              }}
              className="group flex min-h-11 items-center px-1.5"
            >
              <span
                className={cn(
                  "h-2 rounded-full transition-[width,background-color] duration-300",
                  "group-active:bg-white motion-safe:group-active:scale-125",
                  i === realIndex ? "w-6 bg-white" : "w-2 bg-white/50",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
