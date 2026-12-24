"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { CartItemRow } from "@/components/cart-item";
import { useCart } from "@/lib/hooks";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/client";
import { EmptyState } from "@/components/empty-state";
import { money } from "@/lib/utils";

export default function CartPage() {
  const { data: cart, isLoading } = useCart();
  const content = useQuery({ queryKey: ["content"], queryFn: () => api("/api/content") });
  if (isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (!cart?.items.length)
    return <EmptyState className="p-12 space-y-4">
      <p>Your cart is empty.</p>
      <Button asChild><Link href="/products">Browse products</Link></Button></EmptyState>;
  const shipping = cart.subtotalPaise >= (content.data?.settings?.freeShipAbovePaise ?? 49900) ? 0 : (content.data?.settings?.shippingPaise ?? 4900);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px] min-w-0">
      <div className="space-y-3 min-w-0">
        <h1 className="text-2xl font-bold">Cart</h1>
        {cart.items.map((item) => (
          <Card key={item.id} className="py-4">
            <CardContent className="px-4 min-w-0">
              <CartItemRow item={item} linkName />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="h-fit">
        <CardHeader><CardTitle>Order summary</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(cart.subtotalPaise)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{shipping ? money(shipping) : "Free"}</span></div>
          <Separator />
          <div className="flex justify-between text-base font-bold"><span>Total</span><span>{money(cart.subtotalPaise + shipping)}</span></div>
          <Button asChild size="lg" className="w-full mt-2"><Link href="/checkout">Proceed to checkout</Link></Button>
        </CardContent>
      </Card>
    </div>
  );
}
