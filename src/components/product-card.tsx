"use client";
import Link from "next/link";
import { Heart, Loader2, ShoppingCart } from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { money } from "@/lib/utils";
import type { Product } from "@/lib/client";
import { useAddToCart, useMe, useMoveToCart, useToggleWishlist, useWishlist } from "@/lib/hooks";
import { useAuthSheet } from "@/components/auth-sheet";

/**
 * Product card. `action="move"` is used on the wishlist page: the primary
 * button becomes "Move to cart" (adds to cart, removes from wishlist) and
 * the filled heart removes the item — no extra buttons needed.
 */
export function ProductCard({ product, action = "add", index }: { product: Product; index?: number; action?: "add" | "move" }) {
  const { data: me } = useMe();
  const { data: wishlist } = useWishlist(!!me?.user);
  const wishlisted = !!wishlist?.products.some((x) => x.id === product.id);
  const off = product.mrpPaise > product.pricePaise
    ? Math.round((1 - product.pricePaise / product.mrpPaise) * 100) : 0;
  const inStock = product.stock > 0;
  const add = useAddToCart(product);
  const move = useMoveToCart(product);
  const wish = useToggleWishlist(product.id);
  const { openAuth } = useAuthSheet();
  const primary = action === "move" ? move : add;
  return (
    <div className="h-full">
      <Card className="overflow-hidden py-0 gap-0 h-full transition-[border-color,box-shadow] duration-200 hover:border-border sm:hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.18)]">
        <Link href={`/product/${product.slug}`} className="block transition-opacity active:opacity-80">
          <div className="aspect-[4/3] bg-gradient-to-br from-teal-50 to-teal-100 flex items-center justify-center relative overflow-hidden">
            <ProductImage src={product.imageUrl} alt={product.name} priority={index !== undefined && index < 2}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px" />
            {off > 0 && <Badge className="absolute left-2 top-2">{off}% off</Badge>}
          </div>
        </Link>
        <CardContent className="p-3 sm:p-4 flex flex-col gap-1.5 grow min-w-0">
          <Link href={`/product/${product.slug}`} className="font-medium leading-snug hover:underline line-clamp-2 transition-colors active:text-primary">{product.name}</Link>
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
              <Button className="w-full justify-center whitespace-nowrap px-1.5 text-xs min-[400px]:text-[13px] sm:px-2 sm:text-sm" disabled={!inStock || primary.isPending}
                onClick={() => primary.mutate()}>
                {primary.isPending ? <Loader2 className="animate-spin" /> : <ShoppingCart className="hidden min-[400px]:block" />} {!inStock ? "Out of stock" : primary.isPending ? "Adding…" : action === "move" ? "Move to cart" : "Add to cart"}
              </Button>
            </div>
            <Button variant="outline" size="icon" className="shrink-0" aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wishlisted} disabled={wish.isPending} onClick={() => (me?.user ? wish.mutate() : openAuth("login"))}>
              <Heart className={wishlisted ? "fill-rose-600 text-rose-600" : ""} />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
