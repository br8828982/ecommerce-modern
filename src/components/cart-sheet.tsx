"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CartItemRow } from "@/components/cart-item";
import { useCart } from "@/lib/hooks";
import { money } from "@/lib/utils";

const CartSheetContext = React.createContext<{ openCart: () => void }>({ openCart: () => {} });
export const useCartSheet = () => React.useContext(CartSheetContext);

/**
 * Single cart bottom sheet for the whole app. The desktop header cart
 * button and the mobile bottom-nav Cart tab both open it via context,
 * so cart state/behaviour lives in exactly one place.
 */
export function CartSheetProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const { data: cart } = useCart();
  const value = React.useMemo(() => ({ openCart: () => setOpen(true) }), []);

  return (
    <CartSheetContext.Provider value={value}>
      {children}
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="Your cart"
        footer={
          cart?.items.length ? (
            <div className="space-y-3">
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Subtotal</span>
                <span>{money(cart.subtotalPaise)}</span>
              </div>
              <Button asChild size="lg" className="w-full min-h-11">
                <Link href="/checkout" onClick={() => setOpen(false)}>Checkout</Link>
              </Button>
              <Button asChild variant="outline" className="w-full min-h-11">
                <Link href="/cart" onClick={() => setOpen(false)}>View cart</Link>
              </Button>
            </div>
          ) : undefined
        }
      >
        <div className="space-y-4 px-4 py-4 min-w-0">
          {!cart?.items.length && (
            <p className="py-6 text-center text-sm text-muted-foreground">Your cart is empty.</p>
          )}
          <AnimatePresence>
            {cart?.items.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <CartItemRow item={item} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </BottomSheet>
    </CartSheetContext.Provider>
  );
}
