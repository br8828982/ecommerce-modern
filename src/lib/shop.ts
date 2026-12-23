import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { db } from "./db";
import { currentUser } from "./auth";

export async function getCart(create = true) {
  const user = await currentUser();
  const c = await cookies();
  if (user) {
    let cart = await db.cart.findUnique({ where: { userId: user.id } });
    if (!cart && create) cart = await db.cart.create({ data: { userId: user.id } });
    return cart;
  }
  let key = c.get("cart_key")?.value;
  if (!key) {
    if (!create) return null;
    key = randomBytes(16).toString("hex");
    c.set("cart_key", key, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 });
  }
  let cart = await db.cart.findUnique({ where: { guestKey: key } });
  if (!cart && create) cart = await db.cart.create({ data: { guestKey: key } });
  return cart;
}
export async function cartShape(cartId: string) {
  const items = await db.cartItem.findMany({
    where: { cartId },
    include: { variant: { include: { product: { include: { seller: true } }, inventory: true } } },
    orderBy: { id: "asc" },
  });
  const shaped = items.map((i) => {
    const price = i.variant.pricePaise ?? i.variant.product.pricePaise;
    const stock = i.variant.inventory.reduce((s, x) => s + x.onHand - x.reserved, 0);
    return { id: i.id, qty: i.qty, variantId: i.variantId, sku: i.variant.sku, variantName: i.variant.name,
      productId: i.variant.productId, name: i.variant.product.name, slug: i.variant.product.slug,
      imageUrl: i.variant.product.imageUrl, pricePaise: price, mrpPaise: i.variant.product.mrpPaise,
      stock, lineTotalPaise: price * i.qty };
  });
  return { items: shaped, subtotalPaise: shaped.reduce((s, i) => s + i.lineTotalPaise, 0),
    count: shaped.reduce((s, i) => s + i.qty, 0) };
}
export const productInclude = {
  category: true, brand: true, seller: { select: { id: true, businessName: true } },
  variants: { include: { inventory: true } },
} as const;
export function productShape(p: any) {
  const stock = p.variants.reduce((s: number, v: any) => s + v.inventory.reduce((a: number, x: any) => a + x.onHand - x.reserved, 0), 0);
  return { ...p, stock, variants: p.variants.map((v: any) => ({ ...v, stock: v.inventory.reduce((a: number, x: any) => a + x.onHand - x.reserved, 0), inventory: undefined })) };
}
