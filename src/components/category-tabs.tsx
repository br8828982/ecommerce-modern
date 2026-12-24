"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, ChevronLeft, ChevronRight, CookingPot, Cpu, Dumbbell, Gamepad2,
  HeartPulse, LayoutGrid, Shirt, ShoppingBasket, Smartphone, Sparkles, Tv,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type CategoryTab = { id: string; name: string; slug: string };

const ICON_RULES: [RegExp, LucideIcon][] = [
  [/mobile|phone/, Smartphone],
  [/electronic|gadget|computer|laptop/, Cpu],
  [/fashion|cloth|wear|shoe/, Shirt],
  [/grocer|food|kirana/, ShoppingBasket],
  [/home|kitchen|furniture/, CookingPot],
  [/beauty|cosmetic|personal/, Sparkles],
  [/appliance|tv|television/, Tv],
  [/sport|fitness/, Dumbbell],
  [/toy|game|gaming/, Gamepad2],
  [/book|stationery/, BookOpen],
  [/health|pharma|wellness/, HeartPulse],
];

function iconFor(c: CategoryTab): LucideIcon {
  const hay = `${c.slug} ${c.name}`.toLowerCase();
  return ICON_RULES.find(([re]) => re.test(hay))?.[1] ?? LayoutGrid;
}

export function CategoryTabs({
  categories, active, onSelect,
}: {
  categories: CategoryTab[];
  active: string; // "" = For You / All
  onSelect: (slug: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ left: false, right: false });

  const updateFade = () => {
    const el = scroller.current;
    if (!el) return;
    setFade({
      left: el.scrollLeft > 4,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 4,
    });
  };

  // Keep the active tab visible (e.g. deep link / refresh with ?category=)
  useEffect(() => {
    const el = scroller.current;
    const tab = el?.querySelector<HTMLElement>(`[data-slug="${active}"]`);
    if (el && tab) {
      el.scrollTo({ left: tab.offsetLeft - el.clientWidth / 2 + tab.clientWidth / 2, behavior: "smooth" });
    }
    updateFade();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, categories.length]);

  const scrollBy = (dir: number) =>
    scroller.current?.scrollBy({ left: dir * 320, behavior: "smooth" });

  const tabs: (CategoryTab & { icon: LucideIcon })[] = [
    { id: "for-you", name: "For You", slug: "", icon: Sparkles },
    ...categories.map((c) => ({ ...c, icon: iconFor(c) })),
  ];

  return (
    <div className="relative -mx-4">
      <div
        ref={scroller}
        onScroll={updateFade}
        role="tablist"
        aria-label="Categories"
        data-testid="category-tabs"
        className="flex snap-x gap-1 overflow-x-auto scroll-smooth px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((t) => {
          const isActive = t.slug === active;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-slug={t.slug}
              onClick={() => onSelect(t.slug)}
              className={cn(
                "relative flex min-w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 px-2 pt-2 pb-2.5",
                "transition-transform motion-safe:active:scale-95",
              )}
            >
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-full transition-colors",
                  isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-5" strokeWidth={isActive ? 2.4 : 2} />
              </span>
              <span
                className={cn(
                  "text-xs whitespace-nowrap",
                  isActive ? "font-semibold text-primary" : "font-medium text-foreground/80",
                )}
              >
                {t.name}
              </span>
              {isActive && (
                <motion.span
                  layoutId="category-tab-underline"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  className="absolute right-2 bottom-0 left-2 h-[3px] rounded-full bg-primary"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Edge fade hints (only when more tabs are hidden that way) */}
      <div aria-hidden className={cn(
        "pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-background to-transparent transition-opacity",
        fade.left ? "opacity-100" : "opacity-0")} />
      <div aria-hidden className={cn(
        "pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent transition-opacity",
        fade.right ? "opacity-100" : "opacity-0")} />

      {/* Desktop arrows */}
      {fade.left && (
        <button type="button" aria-label="Scroll categories left" onClick={() => scrollBy(-1)}
          className="absolute top-1/2 left-1 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border bg-background shadow-sm md:flex">
          <ChevronLeft className="size-4" />
        </button>
      )}
      {fade.right && (
        <button type="button" aria-label="Scroll categories right" onClick={() => scrollBy(1)}
          className="absolute top-1/2 right-1 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border bg-background shadow-sm md:flex">
          <ChevronRight className="size-4" />
        </button>
      )}
    </div>
  );
}
