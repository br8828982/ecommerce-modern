"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingCart, User } from "lucide-react";
import { useCartSheet } from "@/components/cart-sheet";
import { useAuthSheet } from "@/components/auth-sheet";
import { useCart, useMe, useWishlist } from "@/lib/hooks";
import { cn } from "@/lib/utils";

function TabBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 py-px text-[10px] leading-4 font-bold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * One bottom-nav tab. Press feedback (Material-style): the pill behind
 * the icon fills in and the whole tab scales down slightly while the
 * finger is down, so the tap clearly registers. Transform/opacity/
 * background only — no layout shift. The active tab keeps a soft pill.
 */
function Tab({
  active,
  label,
  badge,
  children,
  ...props
}: {
  active: boolean;
  label: string;
  badge?: number;
  children: React.ReactNode;
} & (
  | ({ href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>)
  | ({ href?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>)
)) {
  const className = cn(
    "group flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[11px] font-medium select-none",
    active ? "text-primary" : "text-muted-foreground",
  );
  const inner = (
    <>
      <span
        className={cn(
          "relative flex h-8 w-14 items-center justify-center rounded-full",
          "transition-[background-color,transform] duration-150 ease-out",
          "group-active:bg-primary/20 motion-safe:group-active:scale-90",
          active && "bg-primary/10",
        )}
      >
        {children}
        {!!badge && <TabBadge count={badge} />}
      </span>
      <span className="transition-transform duration-150 ease-out motion-safe:group-active:scale-95">
        {label}
      </span>
    </>
  );
  if (props.href) {
    const { href, ...rest } = props as { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <Link href={href} aria-current={active ? "page" : undefined} className={className} {...rest}>
        {inner}
      </Link>
    );
  }
  const { href: _href, ...rest } = props as React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
  return (
    <button type="button" className={className} {...rest}>
      {inner}
    </button>
  );
}

const iconProps = (active: boolean) => ({
  className: "size-6",
  fill: active ? "currentColor" : "none",
  strokeWidth: active ? 1.8 : 2,
});

/**
 * Mobile bottom navigation (Flipkart-style): icon on top, small label
 * below, active tab filled + coloured, red count badges on
 * Wishlist/Cart. Hidden from md up, where the header nav takes over.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const user = me?.user;
  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist(!!user);
  const { openCart } = useCartSheet();
  const { openAuth } = useAuthSheet();
  // Optimistic active tab: the tapped tab lights up immediately, before
  // the new page finishes loading, so the tap never feels ignored.
  const [pendingPath, setPendingPath] = React.useState<string | null>(null);
  React.useEffect(() => { setPendingPath(null); }, [pathname]);
  const shownPath = pendingPath ?? pathname;

  const isHome = shownPath === "/";
  const isShop = shownPath.startsWith("/products") || shownPath.startsWith("/product/");
  const isWishlist = shownPath.startsWith("/wishlist");
  const isAccount = ["/account", "/login", "/register", "/orders"].some((p) => shownPath.startsWith(p));
  const isCart = shownPath.startsWith("/cart") || shownPath.startsWith("/checkout");

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background shadow-[0_-2px_12px_rgba(0,0,0,0.06)] md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        <Tab href="/" active={isHome} label="Home" onClick={() => setPendingPath("/")}>
          <Home {...iconProps(isHome)} />
        </Tab>
        <Tab href="/products" active={isShop} label="Shop" onClick={() => setPendingPath("/products")}>
          <LayoutGrid {...iconProps(isShop)} />
        </Tab>
        <Tab href="/wishlist" active={isWishlist} label="Wishlist" badge={wishlist?.products.length ?? 0} onClick={() => setPendingPath("/wishlist")}>
          <Heart {...iconProps(isWishlist)} />
        </Tab>
        {user ? (
        <Tab href="/account" active={isAccount} label="Account" onClick={() => setPendingPath("/account")}>
          {user ? (
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-[11px] font-bold",
                isAccount ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
              )}
              aria-hidden
            >
              {user.name.slice(0, 1).toUpperCase()}
            </span>
          ) : (
            <User {...iconProps(isAccount)} />
          )}
        </Tab>
        ) : (
        <Tab active={isAccount} label="Account" onClick={() => openAuth("login")} aria-label="Login">
          <User {...iconProps(isAccount)} />
        </Tab>
        )}
        <Tab active={isCart} label="Cart" badge={cart?.count ?? 0} onClick={openCart} aria-label="Open cart">
          <ShoppingCart {...iconProps(isCart)} />
        </Tab>
      </div>
    </nav>
  );
}
