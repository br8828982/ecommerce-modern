"use client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { Search, ShoppingCart, Heart, Store, LayoutDashboard } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { api } from "@/lib/client";
import { CartItemRow } from "@/components/cart-item";
import { useCart, useMe, useWishlist } from "@/lib/hooks";
export { useCart, useMe } from "@/lib/hooks";
export { useWishlist as useWishlistCount } from "@/lib/hooks";
import { money } from "@/lib/utils";


function CartDrawer() {
  const { data: cart } = useCart();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Cart">
          <ShoppingCart />
          {!!cart?.count && (
            <motion.span key={cart.count} initial={{ scale: 0.5 }} animate={{ scale: 1 }}
              className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
              {cart.count}
            </motion.span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[92vw] max-w-sm">
        <SheetHeader><SheetTitle>Your cart</SheetTitle></SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 space-y-4 min-w-0">
          {!cart?.items?.length && <p className="text-sm text-muted-foreground">Your cart is empty.</p>}
          <AnimatePresence>
            {cart?.items.map((item) => (
              <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <CartItemRow item={item} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {!!cart?.items?.length && (
          <SheetFooter>
            <Separator />
            <div className="flex justify-between font-semibold"><span>Subtotal</span><span>{money(cart.subtotalPaise)}</span></div>
            <Button asChild size="lg"><Link href="/checkout">Checkout</Link></Button>
            <Button asChild variant="outline"><Link href="/cart">View cart</Link></Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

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
    router.push(slug ? `/product/${slug}` : `/products?search=${encodeURIComponent(term)}`); };
  return (
    <div ref={boxRef} className="relative order-3 w-full min-w-0 sm:order-2 sm:w-auto sm:flex-1 sm:px-4">
      <form className="flex min-w-0 gap-2" onSubmit={(e) => { e.preventDefault();
        go(highlight >= 0 ? results[highlight]?.slug : undefined); }}>
        <Input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setHighlight(-1); }}
          onFocus={() => setOpen(true)} placeholder="Search products…" className="min-w-0" aria-label="Search products"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(h + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(h - 1, -1)); }
            if (e.key === "Escape") setOpen(false);
          }} />
        <Button type="submit"><Search /> <span className="hidden sm:inline">Search</span></Button>
      </form>
      {open && debounced.length >= 2 && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border bg-background shadow-lg sm:inset-x-4">
          {isFetching ? <p className="px-4 py-3 text-sm text-muted-foreground">Searching…</p>
          : results.length ? results.map((r: any, i: number) => (
            <button key={r.id} type="button" onMouseEnter={() => setHighlight(i)} onClick={() => go(r.slug)}
              className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm ${i === highlight ? "bg-muted" : ""}`}>
              <span className="min-w-0"><span className="block truncate font-medium">{r.name}</span>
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
  const { data, isPending: authPending } = useMe();
  const user = data?.user;
  const [q, setQ] = useState("");
  const pathname = usePathname();
  useEffect(() => { setQ(""); }, [pathname]);
  const { data: wishlist } = useWishlist(!!user);
  const wishlistCount = wishlist?.products.length ?? 0;
  const logout = useMutation({
    mutationFn: () => api("/api/auth/logout", { method: "POST" }),
    onSuccess: () => { qc.invalidateQueries(); router.push("/"); },
  });
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight">My Store<span className="text-primary">.</span></Link>
        <LiveSearch q={q} setQ={setQ} />
        <nav className="order-2 ml-auto flex items-center gap-1 sm:order-3 sm:ml-0">
          <Button asChild variant="ghost" className="hidden md:inline-flex"><Link href="/products">Shop</Link></Button>
          <Button asChild variant="ghost" size="icon" className="relative" aria-label="Wishlist"><Link href="/wishlist"><Heart />
            {!!wishlistCount && (
              <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link></Button>
          <CartDrawer />
          {authPending ? (
            <div aria-hidden className="flex size-9 items-center justify-center">
              <div className="size-8 animate-pulse rounded-full bg-muted" />
            </div>
          ) : user ? (
            <DropdownMenu modal={false} onOpenChange={(open) => { if (open) { router.prefetch("/account"); router.prefetch("/sell"); if (user.role === "admin") router.prefetch("/admin"); } }}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11" aria-label="Account">
                  <Avatar><AvatarFallback>{user.name.slice(0, 1).toUpperCase()}</AvatarFallback></Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} collisionPadding={12} className="w-60">
                <DropdownMenuLabel className="truncate px-3 py-2">{user.name}<span className="block text-xs font-normal text-muted-foreground truncate">{user.email}</span></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/account")}>My account & orders</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/sell")}><Store /> Sell</DropdownMenuItem>
                {user.role === "admin" && <DropdownMenuItem onSelect={() => router.push("/admin")}><LayoutDashboard /> Super admin</DropdownMenuItem>}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => logout.mutate()}>Logout</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost"><Link href="/login">Login</Link></Button>
              <Button asChild><Link href="/register">Sign up</Link></Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
