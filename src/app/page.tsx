"use client";
import { EmptyState } from "@/components/empty-state";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { ArrowRight, Loader2, ShieldCheck, Truck, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { BannerCarousel } from "@/components/banner-carousel";
import { CategoryTabs } from "@/components/category-tabs";
import { ProductGridSkeleton, useDelayedFlag } from "@/components/product-skeleton";
import { startNavProgress, finishNavProgress } from "@/components/nav-progress";
import { api, type Product } from "@/lib/client";
import { cn } from "@/lib/utils";

function HomeInner() {
  const router = useRouter();
  const params = useSearchParams();
  const category = params.get("category") ?? "";
  // Optimistic tab: underline/heading/carousel move the instant the tab is
  // tapped, before the URL + product fetch catch up.
  const [pending, setPending] = useState<string | null>(null);
  const shownCategory = pending ?? category;
  useEffect(() => { if (pending !== null && pending === category) setPending(null); }, [pending, category]);
  const products = useQuery({
    queryKey: ["products", "home", category],
    queryFn: () => api(`/api/products${category ? `?category=${encodeURIComponent(category)}` : ""}`),
    placeholderData: keepPreviousData,
  });
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api("/api/categories") });
  const content = useQuery({ queryKey: ["content"], queryFn: () => api("/api/content") });
  const activeCat = cats.data?.categories?.find((c: any) => c.slug === shownCategory);
  // Per-category carousel (Flipkart-style): category tab shows its own
  // banners; none of its own -> general banners; For You -> general.
  const allBanners: any[] = content.data?.banners ?? [];
  const generalBanners = allBanners.filter((b) => !b.categoryId);
  const categoryBanners = shownCategory
    ? allBanners.filter((b) => b.category?.slug === shownCategory)
    : [];
  const banners = categoryBanners.length ? categoryBanners : generalBanners;

  const switching = pending !== null || products.isPlaceholderData;
  const showSkeleton = useDelayedFlag(switching && products.isFetching);
  useEffect(() => {
    if (switching) startNavProgress({ hold: true });
    else finishNavProgress();
  }, [switching]);

  const selectCategory = (slug: string) => {
    if (slug === shownCategory) return;
    setPending(slug);
    startNavProgress({ hold: true });
    router.push(slug ? `/?category=${encodeURIComponent(slug)}` : "/", { scroll: false });
  };

  return (
    <div className="space-y-8 min-w-0">
      {cats.isLoading ? (
        <div className="-mx-4 flex gap-1 overflow-hidden px-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex min-w-[68px] flex-col items-center gap-1.5 px-2 pt-2 pb-2.5">
              <Skeleton className="size-11 rounded-full" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
      ) : (
        <CategoryTabs categories={cats.data?.categories ?? []} active={shownCategory} onSelect={selectCategory} />
      )}

      {content.isLoading ? (
        <Skeleton className="aspect-[2/1] w-full rounded-3xl sm:aspect-[21/9]" />
      ) : banners.length ? (
        <BannerCarousel key={shownCategory || "for-you"} banners={banners} />
      ) : (
      <section
        className="rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 px-6 py-12 text-white sm:px-10">
        <h1 className="max-w-xl text-3xl font-extrabold tracking-tight sm:text-5xl">Shop from many sellers, in one place.</h1>
        <p className="mt-3 max-w-lg text-white/85">Real products, real stock, Cash on Delivery — and your address saved for one-tap checkout next time.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg" variant="secondary"><Link href="/products">Start shopping <ArrowRight /></Link></Button>
          <Button asChild size="lg" variant="outline" className="bg-transparent text-white hover:bg-white/10 hover:text-white"><Link href="/sell"><Store /> Become a seller</Link></Button>
        </div>
        <div className="mt-8 flex flex-wrap gap-6 text-sm text-white/80">
          <span className="flex items-center gap-2"><Truck className="size-4" /> COD available</span>
          <span className="flex items-center gap-2"><ShieldCheck className="size-4" /> Secure checkout</span>
        </div>
      </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            {activeCat ? activeCat.name : "Featured products"}
            {switching && <Loader2 aria-label="Loading" className="size-4 animate-spin text-primary" />}
          </h2>
          <Button asChild variant="link">
            <Link href={shownCategory ? `/products?category=${encodeURIComponent(shownCategory)}` : "/products"}>
              View all <ArrowRight />
            </Link>
          </Button>
        </div>
        {products.isLoading || showSkeleton ? (
          <ProductGridSkeleton count={8} />
        ) : products.data?.products?.length ? (
          <div className={cn(
            "grid grid-cols-2 gap-4 transition-opacity duration-200 md:grid-cols-3 lg:grid-cols-4",
            switching && "pointer-events-none opacity-50",
          )}>
            {products.data.products.map((p: Product, i: number) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        ) : (
          <EmptyState>
            {activeCat
              ? `No products in ${activeCat.name} yet.`
              : "No products yet. Sellers can add products from the Sell page."}
          </EmptyState>
        )}
      </section>
      {!!content.data?.faqs?.length && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Frequently asked questions</h2>
          <div className="space-y-2">
            {content.data.faqs.map((f: any) => (
              <details key={f.id} className="rounded-xl border bg-card p-4">
                <summary className="cursor-pointer font-medium">{f.question}</summary>
                <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="space-y-8"><Skeleton className="h-[76px] w-full rounded-xl" /><Skeleton className="aspect-[2/1] w-full rounded-3xl sm:aspect-[21/9]" /></div>}>
      <HomeInner />
    </Suspense>
  );
}
