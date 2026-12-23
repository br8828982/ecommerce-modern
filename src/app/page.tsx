"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ShieldCheck, Truck, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { api, type Product } from "@/lib/client";

export default function Home() {
  const products = useQuery({ queryKey: ["products", "home"], queryFn: () => api("/api/products") });
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api("/api/categories") });
  const content = useQuery({ queryKey: ["content"], queryFn: () => api("/api/content") });
  return (
    <div className="space-y-10 min-w-0">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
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
      </motion.section>

      {!!content.data?.banners?.length && (
        <section className="grid gap-3 sm:grid-cols-2">
          {content.data.banners.map((b: any) => (
            <Link key={b.id} href={b.linkUrl || "/products"}
              className="rounded-2xl border bg-card p-5 shadow-sm transition hover:shadow-md min-w-0">
              <p className="font-bold break-words">{b.title}</p>
              {b.subtitle && <p className="mt-1 text-sm text-muted-foreground break-words">{b.subtitle}</p>}
            </Link>
          ))}
        </section>
      )}
      <section>
        <h2 className="mb-3 text-xl font-bold">Categories</h2>
        <div className="flex flex-wrap gap-2">
          {cats.isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-9 w-28 rounded-full" />)}
          {cats.data?.categories?.map((c: any) => (
            <Button key={c.id} asChild variant="outline" className="rounded-full">
              <Link href={`/products?category=${c.slug}`}>{c.name}</Link>
            </Button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Featured products</h2>
          <Button asChild variant="link"><Link href="/products">View all <ArrowRight /></Link></Button>
        </div>
        {products.isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-xl" />)}
          </div>
        ) : products.data?.products?.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.data.products.map((p: Product, i: number) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">No products yet. Sellers can add products from the Sell page.</div>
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
