export async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message ?? "Something went wrong");
  return data;
}
export type CartItem = {
  id: string; qty: number; variantId: string; sku: string; variantName: string;
  productId: string; name: string; slug: string; imageUrl?: string | null;
  pricePaise: number; mrpPaise: number; stock: number; lineTotalPaise: number;
};
export type CartData = { items: CartItem[]; subtotalPaise: number; count: number };
export type WishlistData = { products: Product[] };
export type MeData = { user: { id: string; name: string; email: string; role: string;
  seller?: { id: string; businessName: string; status: string } | null } | null };
export type Product = {
  id: string; name: string; slug: string; description?: string | null; imageUrl?: string | null;
  pricePaise: number; mrpPaise: number; status: string; stock: number; featured?: boolean;
  category?: { name: string; slug: string } | null; seller?: { businessName: string };
  variants: { id: string; sku: string; name: string; pricePaise?: number | null; stock: number }[];
};
