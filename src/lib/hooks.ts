"use client";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type CartData, type CartItem, type MeData, type Product, type WishlistData } from "@/lib/client";
import { useAuthSheet } from "@/components/auth-sheet";

export const cartKey = ["cart"] as const;
export const wishlistKey = ["wishlist"] as const;

export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: () => api<MeData>("/api/auth/me"), staleTime: 5 * 60_000, refetchOnWindowFocus: false });
}
export function useCart() {
  return useQuery({ queryKey: cartKey, queryFn: () => api<CartData>("/api/cart") });
}
export function useWishlist(enabled: boolean) {
  return useQuery({ queryKey: wishlistKey, queryFn: () => api<WishlistData>("/api/wishlist"), enabled });
}

const toggleWishlist = (productId: string) =>
  api<{ wishlisted: boolean }>("/api/wishlist", { method: "POST", body: JSON.stringify({ productId }) });
const addToCart = (variantId: string) =>
  api<CartData>("/api/cart", { method: "POST", body: JSON.stringify({ variantId, qty: 1 }) });
const setCartQty = (itemId: string, qty: number) =>
  api<CartData>("/api/cart", { method: "PATCH", body: JSON.stringify({ itemId, qty }) });

/** Heart toggle used by product cards and the product page. */
export function useToggleWishlist(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => toggleWishlist(productId),
    onSuccess: ({ wishlisted }) => {
      qc.invalidateQueries({ queryKey: wishlistKey });
      toast.success(wishlisted ? "Added to wishlist" : "Removed from wishlist");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Plain add-to-cart (first in-stock variant). */
export function useAddToCart(product: Product) {
  const qc = useQueryClient();
  const variant = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  return useMutation({
    mutationFn: () => addToCart(variant.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: cartKey }); toast.success("Added to cart"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Wishlist → cart: add first in-stock variant, then remove from wishlist. */
export function useMoveToCart(product: Product) {
  const qc = useQueryClient();
  const variant = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  return useMutation({
    mutationFn: async () => {
      await addToCart(variant.id);
      const wishlist = await qc.fetchQuery({ queryKey: wishlistKey, queryFn: () => api<WishlistData>("/api/wishlist") });
      if (wishlist.products.some((p) => p.id === product.id)) await toggleWishlist(product.id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cartKey });
      qc.invalidateQueries({ queryKey: wishlistKey });
      toast.success("Moved to cart");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Cart → wishlist: save product (if not already saved), then remove from cart. Guests keep their cart. */
export function useMoveToWishlist() {
  const qc = useQueryClient();
  const { openAuth } = useAuthSheet();
  const { data: me } = useMe();
  return useMutation({
    mutationFn: async (item: CartItem) => {
      if (!me?.user) {
        toast("Login to save items to your wishlist", {
          action: { label: "Login", onClick: () => openAuth("login") },
        });
        return false;
      }
      const wishlist = await qc.fetchQuery({ queryKey: wishlistKey, queryFn: () => api<WishlistData>("/api/wishlist") });
      const alreadySaved = wishlist.products.some((p) => p.id === item.productId);
      if (!alreadySaved) await toggleWishlist(item.productId);
      await setCartQty(item.id, 0);
      return true;
    },
    onSuccess: (moved) => {
      if (!moved) return;
      qc.invalidateQueries({ queryKey: cartKey });
      qc.invalidateQueries({ queryKey: wishlistKey });
      toast.success("Moved to wishlist");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Quantity stepper / remove for a cart line. */
export function useUpdateCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, qty }: { itemId: string; qty: number }) => setCartQty(itemId, qty),
    onSuccess: () => qc.invalidateQueries({ queryKey: cartKey }),
    onError: (e: Error) => toast.error(e.message),
  });
}
