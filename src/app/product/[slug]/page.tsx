"use client";
import { EmptyState } from "@/components/empty-state";
import { use, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, Loader2, ShoppingCart, Truck, ShieldCheck, Star } from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { api } from "@/lib/client";
import { money, cn } from "@/lib/utils";
import { useMe, useToggleWishlist, useWishlist } from "@/lib/hooks";
import { useAuthSheet } from "@/components/auth-sheet";

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const qc = useQueryClient();
  const [variantId, setVariantId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ["product", slug], queryFn: () => api(`/api/products/${slug}`) });
  const p = data?.product;
  const variant = p?.variants.find((v: any) => v.id === variantId) ?? p?.variants[0];
  const add = useMutation({
    mutationFn: () => api("/api/cart", { method: "POST", body: JSON.stringify({ variantId: variant.id, qty }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cart"] }); toast.success("Added to cart"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const wish = useToggleWishlist(p?.id ?? "");
  const { data: me } = useMe();
  const { openAuth } = useAuthSheet();
  const { data: wishlist } = useWishlist(!!me?.user);
  const wishlisted = !!p && !!wishlist?.products.some((x) => x.id === p.id);
  const reviews = useQuery({ queryKey: ["reviews", p?.id], queryFn: () => api(`/api/reviews?productId=${p.id}`), enabled: !!p?.id });
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", body: "" });
  const submitReview = useMutation({
    mutationFn: () => api("/api/reviews", { method: "POST", body: JSON.stringify({ productId: p.id, ...reviewForm }) }),
    onSuccess: (d: any) => { qc.invalidateQueries({ queryKey: ["reviews", p.id] });
      toast.success(d?.message ?? "Review submitted. It will appear after admin approval."); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isLoading) return <div className="grid gap-8 md:grid-cols-2"><Skeleton className="aspect-square rounded-2xl" /><div className="space-y-3"><Skeleton className="h-8 w-3/4" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-24 w-full" /></div></div>;
  if (!p) return <EmptyState>Product not found.</EmptyState>;
  const price = variant?.pricePaise ?? p.pricePaise;
  const off = p.mrpPaise > price ? Math.round((1 - price / p.mrpPaise) * 100) : 0;
  return (
    <div className="grid gap-8 md:grid-cols-2 min-w-0">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-teal-50 to-teal-100 flex items-center justify-center">
        <ProductImage src={p.imageUrl} alt={p.name} priority iconClassName="size-24"
          sizes="(max-width: 768px) 100vw, 50vw" />
        {off > 0 && <Badge className="absolute left-3 top-3">{off}% off</Badge>}
      </div>
      <div className="min-w-0 space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">{p.category?.name} · Sold by {p.seller?.businessName}</p>
          <h1 className="text-2xl font-bold sm:text-3xl break-words">{p.name}</h1>
        </div>
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-3xl font-extrabold">{money(price)}</span>
          {off > 0 && <span className="text-muted-foreground line-through">{money(p.mrpPaise)}</span>}
          <span className="text-xs text-muted-foreground">incl. GST</span>
        </div>
        <p className={variant?.stock > 0 ? "text-sm font-medium text-teal-700" : "text-sm font-medium text-destructive"}>
          {variant?.stock > 0 ? `In stock (${variant.stock} available)` : "Out of stock"}
        </p>
        {p.variants.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {p.variants.map((v: any) => (
              <Button key={v.id} variant={variant?.id === v.id ? "default" : "outline"} onClick={() => setVariantId(v.id)}>{v.name}</Button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Decrease quantity" disabled={qty<=1} onClick={() => setQty(Math.max(1, qty - 1))}>−</Button>
            <span className="w-8 text-center font-medium">{qty}</span>
            <Button variant="outline" size="icon" aria-label="Increase quantity" disabled={!variant?.stock || qty>=(variant?.stock??1)} onClick={() => setQty(Math.min(variant?.stock ?? 1, qty + 1))}>+</Button>
          </div>
          <div className="min-w-[160px] flex-1">
            <Button size="lg" className="w-full" disabled={!variant?.stock || add.isPending} onClick={() => add.mutate()}>{add.isPending ? <><Loader2 className="animate-spin" /> Adding…</> : <><ShoppingCart /> Add to cart</>}</Button>
          </div>
          <Button size="lg" variant="outline" className="min-w-[140px] flex-1 sm:flex-none" aria-pressed={wishlisted} disabled={wish.isPending} onClick={() => (me?.user ? wish.mutate() : openAuth("login"))}>
            <Heart className={wishlisted ? "fill-rose-600 text-rose-600" : ""} /> {wishlisted ? "Wishlisted" : "Wishlist"}
          </Button>
        </div>
        <Separator />
        <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{p.description}</p>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <span className="flex items-center gap-2"><Truck className="size-4 text-primary" /> COD available</span>
          <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /> Secure checkout</span>
        </div>
      </div>
      <section className="space-y-4 md:col-span-2 min-w-0">
        <h2 className="text-xl font-bold">Reviews
          {reviews.data?.count ? <span className="ml-2 text-base font-medium text-muted-foreground">
            ★ {reviews.data.average?.toFixed(1)} ({reviews.data.count})</span> : null}</h2>
        {reviews.data?.reviews?.length ? reviews.data.reviews.map((r: any) => (
          <div key={r.id} className="rounded-xl border p-4 text-sm space-y-1">
            <p className="flex items-center gap-1 font-medium">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`size-4 ${i < r.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />))}
              <span className="ml-1">{r.user.name}</span></p>
            {r.title && <p className="font-medium">{r.title}</p>}
            {r.body && <p className="text-muted-foreground whitespace-pre-wrap break-words">{r.body}</p>}
          </div>
        )) : <p className="text-sm text-muted-foreground">No reviews yet. Verified purchasers can review after delivery.</p>}
        {reviews.data?.mine && reviews.data.mine.status !== "approved" && (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            Your review is <span className="font-semibold text-foreground">{reviews.data.mine.status}</span>
            {reviews.data.mine.status === "pending"
              ? " — it will appear here after admin approval."
              : " — it is not shown publicly. You can edit and resubmit it below."}
          </p>)}
        {me?.user ? <form className="space-y-3 rounded-xl border p-4 max-w-lg" onSubmit={(e) => { e.preventDefault(); submitReview.mutate(); }}>
          <p className="font-semibold">Write a review</p>
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <button key={i} type="button" aria-label={`${i + 1} stars`} className="flex size-11 items-center justify-center"
                onClick={() => setReviewForm({ ...reviewForm, rating: i + 1 })}>
                <Star className={`size-7 ${i < reviewForm.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
              </button>))}
          </div>
          <div><Label htmlFor="[slug]-title-1">Title</Label><Input id="[slug]-title-1" value={reviewForm.title}
            onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} /></div>
          <div><Label htmlFor="[slug]-your-review-2">Your review</Label><Textarea id="[slug]-your-review-2" value={reviewForm.body}
            onChange={(e) => setReviewForm({ ...reviewForm, body: e.target.value })} /></div>
          <Button disabled={submitReview.isPending}>Submit review</Button>
          <p className="text-xs text-muted-foreground">Only customers who received this product can review it. Reviews appear after admin approval.</p>
        </form> : <p className="text-sm text-muted-foreground">Login after delivery to write a review. <button type="button" className="font-medium text-primary underline underline-offset-4" onClick={() => openAuth("login")}>Login</button></p>}
      </section>
    </div>
  );
}
