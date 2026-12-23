"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { SearchX, SlidersHorizontal } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ProductCard } from "@/components/product-card";
import { api, type Product } from "@/lib/client";

function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  const brand = params.get("brand") ?? "";
  const min = params.get("min") ?? "";
  const max = params.get("max") ?? "";
  const sort = params.get("sort") ?? "featured";
  const stock = params.get("stock") === "1";
  const [minInput, setMinInput] = useState(min);
  const [maxInput, setMaxInput] = useState(max);
  const [drawerOpen, setDrawerOpen] = useState(false);
  useEffect(() => { setMinInput(min); setMaxInput(max); }, [min, max]);

  const setParam = (updates: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) v ? next.set(k, v) : next.delete(k);
    router.push(`/products?${next.toString()}`);
  };
  const qs = new URLSearchParams();
  if (search) qs.set("search", search);
  if (category) qs.set("category", category);
  if (brand) qs.set("brand", brand);
  if (min) qs.set("min", min);
  if (max) qs.set("max", max);
  if (sort !== "featured") qs.set("sort", sort);
  if (stock) qs.set("stock", "1");

  const { data, isLoading } = useQuery({
    queryKey: ["products", qs.toString()],
    queryFn: () => api(`/api/products?${qs.toString()}`),
    placeholderData: keepPreviousData,
  });
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api("/api/categories") });
  const hasFilters = !!(category || brand || min || max || stock || search);
  const activeFilterCount = [!!category, !!brand, !!(min || max), stock].filter(Boolean).length;
  const resultCount = data?.products?.length;

  const renderFilters = () => (
    <div className="space-y-4">
      <div>
        <Label>Category</Label>
        <Select value={category || "all"} onValueChange={(v) => setParam({ category: v === "all" ? "" : v })}>
          <SelectTrigger className="w-full"><SelectValue placeholder="All categories" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {cats.data?.categories?.map((c: any) => <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Brand</Label>
        <Select value={brand || "all"} onValueChange={(v) => setParam({ brand: v === "all" ? "" : v })}>
          <SelectTrigger className="w-full"><SelectValue placeholder="All brands" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All brands</SelectItem>
            {cats.data?.brands?.map((b: any) => <SelectItem key={b.id} value={b.slug}>{b.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Price range (₹)</Label>
        <div className="flex items-center gap-2">
          <Input type="number" min="0" placeholder="Min" value={minInput} onChange={(e) => setMinInput(e.target.value)} />
          <span className="text-muted-foreground">–</span>
          <Input type="number" min="0" placeholder="Max" value={maxInput} onChange={(e) => setMaxInput(e.target.value)} />
        </div>
        <Button size="sm" variant="outline" className="mt-2 w-full"
          onClick={() => setParam({ min: minInput, max: maxInput })}>Apply price</Button>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={stock} className="size-4 accent-teal-700"
          onChange={(e) => setParam({ stock: e.target.checked ? "1" : "" })} />
        In stock only
      </label>
    </div>
  );

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-2xl font-bold capitalize">
          {search ? `Results for “${search}”` : category ? category.replace(/-/g, " ") : "All products"}
        </h1>
        <span className="text-sm text-muted-foreground">{data?.products ? `${data.products.length} product(s)` : ""}</span>
      </div>

      {/* Toolbar: full width on mobile (Filters + Sort share it), sort right on desktop */}
      <div className="flex w-full items-center gap-2 lg:justify-end">
        <Button variant="outline" className="min-w-0 flex-1 lg:hidden" onClick={() => setDrawerOpen(true)}>
          <SlidersHorizontal /> Filters
          {activeFilterCount > 0 && (
            <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 py-0.5 text-xs font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </Button>
        <Select value={sort} onValueChange={(v) => setParam({ sort: v === "featured" ? "" : v })}>
          <SelectTrigger className="min-w-0 flex-1 lg:w-48 lg:flex-none" aria-label="Sort products"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="featured">Featured</SelectItem>
            <SelectItem value="price-asc">Price: low to high</SelectItem>
            <SelectItem value="price-desc">Price: high to low</SelectItem>
            <SelectItem value="newest">Newest first</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Mobile / tablet filter drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="w-[85vw] max-w-sm">
          <SheetHeader className="border-b pb-3">
            <SheetTitle>Filters{activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ""}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4">{renderFilters()}</div>
          <SheetFooter className="border-t">
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" disabled={!hasFilters}
                onClick={() => { setMinInput(""); setMaxInput(""); router.push("/products"); }}>
                Clear all
              </Button>
              <Button className="flex-1" onClick={() => {
                if (minInput !== min || maxInput !== max) setParam({ min: minInput, max: maxInput });
                setDrawerOpen(false);
              }}>
                Show results{resultCount !== undefined ? ` (${resultCount})` : ""}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr] min-w-0">
        <aside className="hidden lg:block min-w-0">
          <div className="sticky top-28 rounded-xl border p-4 space-y-4">
            {renderFilters()}
            {hasFilters && <Button size="sm" variant="ghost" className="w-full" asChild><Link href="/products">Clear all filters</Link></Button>}
          </div>
        </aside>
        <div className="min-w-0">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-xl" />)}
            </div>
          ) : data?.products?.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {data.products.map((p: Product, i: number) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed p-10 text-center space-y-3">
              <SearchX className="mx-auto size-10 text-muted-foreground" />
              <p className="font-semibold">No products found</p>
              <p className="text-sm text-muted-foreground">
                {search ? `Nothing matched “${search}” with these filters.` : "No products match these filters."} Try a different search or clear the filters.
              </p>
              <Button asChild variant="outline"><Link href="/products">View all products</Link></Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
export default function Products() { return <Suspense><Inner /></Suspense>; }
