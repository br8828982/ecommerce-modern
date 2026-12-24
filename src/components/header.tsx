"use client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { Search, ShoppingCart, Heart, Store, LayoutDashboard, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { api } from "@/lib/client";
import { ProductImage } from "@/components/product-image";
import { useCart, useMe, useWishlist } from "@/lib/hooks";
export { useCart, useMe } from "@/lib/hooks";
export { useWishlist as useWishlistCount } from "@/lib/hooks";
import { money } from "@/lib/utils";
import { useCartSheet } from "@/components/cart-sheet";
import { useAuthSheet } from "@/components/auth-sheet";
import { startNavProgress } from "@/components/nav-progress";


function LiveSearch({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  const router = useRouter();
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = setTimeout(() => setDebounced(q.trim()), 300); return () => clearTimeout(id); }, [q]);
  const pathname = usePathname();
  useEffect(() => { setOpen(false); setDebounced(""); setHighlight(-1); }, [pathname]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  const { data, isFetching } = useQuery({
    queryKey: ["live-search", debounced],
    queryFn: () => api(`/api/search?q=${encodeURIComponent(debounced)}`),
    enabled: debounced.length >= 2, staleTime: 30_000, placeholderData: keepPreviousData,
  });
  const results = data?.results ?? [];
  const go = (slug?: string) => { setOpen(false);
    const term = q; setQ(""); setDebounced(""); setHighlight(-1);
    startNavProgress(); router.push(slug ? `/product/${slug}` : `/products?search=${encodeURIComponent(term)}`); };
  return (
    <div ref={boxRef} className="relative order-3 w-full min-w-0 md:order-2 md:w-auto md:flex-1 md:px-4">
      {/* Flipkart-style search: full-width rounded field, magnifier inside,
          no separate button (live suggestions + Enter cover it) */}
      <form className="relative min-w-0" onSubmit={(e) => { e.preventDefault();
        go(highlight >= 0 ? results[highlight]?.slug : undefined); }}>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setHighlight(-1); }}
          onFocus={() => setOpen(true)} placeholder="Search for Products" aria-label="Search products"
          className="h-11 min-w-0 rounded-full bg-muted/60 pr-11 pl-11 text-[15px] shadow-none focus-visible:bg-background"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(h + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(h - 1, -1)); }
            if (e.key === "Escape") setOpen(false);
          }} />
        {!!q && (
          <button type="button" aria-label="Clear search"
            className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground active:bg-muted motion-safe:active:scale-90"
            onClick={() => { setQ(""); setDebounced(""); setHighlight(-1); setOpen(false); }}>
            <X className="size-5" />
          </button>
        )}
      </form>
      {open && debounced.length >= 2 && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border bg-background shadow-lg md:inset-x-4">
          {isFetching ? <p className="px-4 py-3 text-sm text-muted-foreground">Searching…</p>
          : results.length ? results.map((r: any, i: number) => (
            <button key={r.id} type="button" onMouseEnter={() => setHighlight(i)} onClick={() => go(r.slug)}
              className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors active:bg-muted ${i === highlight ? "bg-muted" : ""}`}>
              <span className="relative size-11 shrink-0 overflow-hidden rounded-md bg-gradient-to-br from-teal-50 to-teal-100 flex items-center justify-center">
                <ProductImage src={r.imageUrl} alt="" sizes="44px" iconClassName="size-5" />
              </span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.name}</span>
                {r.category && <span className="block text-xs text-muted-foreground">{r.category.name}</span>}</span>
              <span className="shrink-0 font-semibold">{money(r.pricePaise)}</span>
            </button>))
          : <p className="px-4 py-3 text-sm text-muted-foreground">No products found for “{debounced}”.</p>}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const router = useRouter();
  const qc = useQueryClient();
  // ["me"] is seeded server-side in Providers, so `data` is present on
  // first paint — no pending placeholder, no auth flash either way.
  const { data } = useMe();
  const user = data?.user;
  const [q, setQ] = useState("");
  const pathname = usePathname();
  useEffect(() => { setQ(""); }, [pathname]);
  const { data: wishlist } = useWishlist(!!user);
  const { data: cart } = useCart();
  const { openCart } = useCartSheet();
  const { openAuth } = useAuthSheet();
  const wishlistCount = wishlist?.products.length ?? 0;
  const logout = useMutation({
    mutationFn: () => api("/api/auth/logout", { method: "POST" }),
    onSuccess: () => { qc.invalidateQueries(); router.push("/"); },
  });
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight transition-opacity active:opacity-60">My Store<span className="text-primary">.</span></Link>
        <LiveSearch q={q} setQ={setQ} />
        <nav className="order-2 ml-auto hidden items-center gap-1 md:order-3 md:ml-0 md:flex" aria-label="Account">
          <Button asChild variant="ghost"><Link href="/products">Shop</Link></Button>
          <Button asChild variant="ghost" size="icon" className="relative" aria-label="Wishlist"><Link href="/wishlist"><Heart />
            {!!wishlistCount && (
              <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold text-white">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link></Button>
          <Button variant="ghost" size="icon" className="relative" aria-label="Cart" onClick={openCart}>
            <ShoppingCart />
            {!!cart?.count && (
              <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold text-white">
                {cart.count > 99 ? "99+" : cart.count}
              </span>
            )}
          </Button>
          {user ? (
            <DropdownMenu modal={false} onOpenChange={(open) => { if (open) { router.prefetch("/account"); router.prefetch("/sell"); if (user.role === "admin") router.prefetch("/admin"); } }}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11" aria-label="Account">
                  <Avatar><AvatarFallback>{user.name.slice(0, 1).toUpperCase()}</AvatarFallback></Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} collisionPadding={12} className="w-60">
                <DropdownMenuLabel className="truncate px-3 py-2">{user.name}<span className="block text-xs font-normal text-muted-foreground truncate">{user.email}</span></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => { startNavProgress(); router.push("/account"); }}>My account & orders</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => { startNavProgress(); router.push("/sell"); }}><Store /> Sell</DropdownMenuItem>
                {user.role === "admin" && <DropdownMenuItem onSelect={() => { startNavProgress(); router.push("/admin"); }}><LayoutDashboard /> Super admin</DropdownMenuItem>}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => logout.mutate()}>Logout</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" onClick={() => openAuth("login")}>Login</Button>
              <Button onClick={() => openAuth("register")}>Sign up</Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
