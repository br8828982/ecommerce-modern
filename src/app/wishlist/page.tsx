"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { useMe, useWishlist } from "@/lib/hooks";
import { LoginButton } from "@/components/auth-sheet";

export default function Wishlist() {
  const { data: me } = useMe();
  const { data, isLoading } = useWishlist(!!me?.user);
  if (!me?.user) return <div className="rounded-xl border border-dashed p-12 text-center space-y-4">
    <p className="text-muted-foreground">Login to see your wishlist.</p><LoginButton /></div>;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Wishlist{data?.products.length ? ` (${data.products.length})` : ""}</h1>
      {isLoading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>
      : data?.products.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {data.products.map((p) => <ProductCard key={p.id} product={p} action="move" />)}</div>
      : <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">Your wishlist is empty.</div>}
    </div>
  );
}
