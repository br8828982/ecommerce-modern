"use client";
import Link from "next/link";
import { Heart, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/product-image";
import { money } from "@/lib/utils";
import { useMoveToWishlist, useUpdateCartItem } from "@/lib/hooks";
import type { CartItem } from "@/lib/client";

/** One cart line, shared by the cart drawer and the cart page. */
export function CartItemRow({ item, linkName = false }: { item: CartItem; linkName?: boolean }) {
  const update = useUpdateCartItem();
  const moveToWishlist = useMoveToWishlist();
  const busy = update.isPending || moveToWishlist.isPending;
  const name = linkName
    ? <Link href={`/product/${item.slug}`} className="font-medium hover:underline break-words">{item.name}</Link>
    : <p className="text-sm font-medium truncate">{item.name}</p>;
  return (
    <div className="flex gap-3 min-w-0">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-teal-50 to-teal-100 flex items-center justify-center">
        <ProductImage src={item.imageUrl} alt={item.name} sizes="64px" iconClassName="size-6" />
      </div>
      <div className="min-w-0 flex-1">
        {name}
        <p className="text-xs text-muted-foreground">{item.variantName} · {money(item.pricePaise)}{linkName ? " each" : ""}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <Button variant="outline" size="icon" className="size-10 sm:size-7" aria-label="Decrease quantity"
            disabled={busy} onClick={() => update.mutate({ itemId: item.id, qty: item.qty - 1 })}>
            <Minus className="size-3" />
          </Button>
          <span className="w-7 text-center text-sm">{item.qty}</span>
          <Button variant="outline" size="icon" className="size-10 sm:size-7" aria-label="Increase quantity"
            disabled={busy} onClick={() => update.mutate({ itemId: item.id, qty: item.qty + 1 })}>
            <Plus className="size-3" />
          </Button>
          <Button variant="ghost" size="icon" className="size-10 sm:size-7 text-destructive" aria-label="Remove from cart"
            disabled={busy} onClick={() => update.mutate({ itemId: item.id, qty: 0 })}>
            <Trash2 className="size-3.5" />
          </Button>
          <Button variant="ghost" className="min-h-10 px-2 text-xs text-muted-foreground hover:text-foreground"
            disabled={busy} onClick={() => moveToWishlist.mutate(item)}>
            <Heart className="size-3.5" /> Move to wishlist
          </Button>
        </div>
      </div>
      <span className="shrink-0 text-sm font-semibold">{money(item.lineTotalPaise)}</span>
    </div>
  );
}
