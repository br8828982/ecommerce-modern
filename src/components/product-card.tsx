"use client";
import Link from "next/link";
import { Heart, ShoppingCart, Package } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { money } from "@/lib/utils";
import type { Product } from "@/lib/client";
import { useAddToCart, useMe, useMoveToCart, useToggleWishlist, useWishlist } from "@/lib/hooks";

/**
 * Product card. `action="move"` is used on the wishlist page: the primary
 * button becomes "Move to cart" (adds to cart, removes from wishlist) and
 * the filled heart removes the item — no extra buttons needed.
 */
export function ProductCard({ product, action = "add" }: { product: Product; index?: number; action?: "add" | "move" }) {
  const { data: me } = useMe();
  const { data: wishlist } = useWishlist(!!me?.user);
  const wishlisted = !!wishlist?.products.some((x) => x.id === product.id);
  const off = product.mrpPaise > product.pricePaise
    ? Math.round((1 - product.pricePaise / product.mrpPaise) * 100) : 0;
  const inStock = product.stock > 0;
  const add = useAddToCart(product);
  const move = useMoveToCart(product);
  const wish = useToggleWishlist(product.id);
  const primary = action === "move" ? move : add;
  return (
    <div className="h-full">
      <Card className="overflow-hidden py-0 gap-0 h-full">
        <Link href={`/product/${product.slug}`} className="block">
          <div className="aspect-[4/3] bg-gradient-to-br from-teal-50 to-teal-100 flex items-center justify-center relative">
            {product.imageUrl
              ? <img src={product.imageUrl} alt={product.name} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
              : <Package className="size-14 text-teal-700/40" />}
            {off > 0 && <Badge className="absolute left-2 top-2">{off}% off</Badge>}
          </div>
        </Link>
        <CardContent className="p-3 sm:p-4 flex flex-col gap-1.5 grow min-w-0">
          <Link href={`/product/${product.slug}`} className="font-medium leading-snug hover:underline line-clamp-2">{product.name}</Link>
          <span className="text-xs text-muted-foreground">{product.seller?.businessName}</span>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-lg font-bold">{money(product.pricePaise)}</span>
            {off > 0 && <span className="text-sm text-muted-foreground line-through">{money(product.mrpPaise)}</span>}
          </div>
          <span className={inStock ? "text-xs text-teal-700 font-medium" : "text-xs text-destructive font-medium"}>
            {inStock ? "In stock" : "Out of stock"}
          </span>
          <div className="mt-auto flex gap-2 pt-2">
            <div className="min-w-0 flex-1">
              <Button className="w-full min-h-10 justify-center whitespace-nowrap px-1.5 text-xs min-[400px]:text-[13px] sm:px-2 sm:text-sm" disabled={!inStock || primary.isPending}
                onClick={() => primary.mutate()}>
                <ShoppingCart className="hidden min-[400px]:block" /> {!inStock ? "Out of stock" : action === "move" ? "Move to cart" : "Add to cart"}
              </Button>
            </div>
            <Button variant="outline" size="icon" className="shrink-0 size-10" aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wishlisted} disabled={wish.isPending} onClick={() => wish.mutate()}>
              <Heart className={wishlisted ? "fill-rose-600 text-rose-600" : ""} />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
