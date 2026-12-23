import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCart, cartShape } from "@/lib/shop";
import { err, body } from "@/lib/api";
import { originOk } from "@/lib/auth";
export async function GET() {
  const cart = await getCart(false);
  return NextResponse.json(cart ? await cartShape(cart.id) : { items: [], subtotalPaise: 0, count: 0 });
}
const addSchema = z.object({ variantId: z.string().min(1), qty: z.number().int().min(1).max(100).default(1) });
export async function POST(req: Request) {
  if (!originOk(req)) return err(403, "Bad origin");
  const parsed = addSchema.safeParse(await body(req));
  if (!parsed.success) return err(400, "Invalid item");
  const variant = await db.variant.findUnique({ where: { id: parsed.data.variantId }, include: { product: true, inventory: true } });
  if (!variant || variant.product.status !== "active") return err(404, "Product not available");
  const stock = variant.inventory.reduce((s, x) => s + x.onHand - x.reserved, 0);
  const cart = await getCart();
  const existing = await db.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart!.id, variantId: variant.id } } });
  const qty = (existing?.qty ?? 0) + parsed.data.qty;
  if (qty > stock) return err(400, `Only ${stock} in stock`);
  await db.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart!.id, variantId: variant.id } },
    create: { cartId: cart!.id, variantId: variant.id, qty },
    update: { qty },
  });
  return NextResponse.json(await cartShape(cart!.id));
}
const patchSchema = z.object({ itemId: z.string().min(1), qty: z.number().int().min(0).max(100) });
export async function PATCH(req: Request) {
  if (!originOk(req)) return err(403, "Bad origin");
  const parsed = patchSchema.safeParse(await body(req));
  if (!parsed.success) return err(400, "Invalid update");
  const cart = await getCart(false);
  if (!cart) return err(404, "Cart not found");
  const item = await db.cartItem.findFirst({ where: { id: parsed.data.itemId, cartId: cart.id }, include: { variant: { include: { inventory: true } } } });
  if (!item) return err(404, "Item not found");
  if (parsed.data.qty === 0) await db.cartItem.delete({ where: { id: item.id } });
  else {
    const stock = item.variant.inventory.reduce((s, x) => s + x.onHand - x.reserved, 0);
    if (parsed.data.qty > stock) return err(400, `Only ${stock} in stock`);
    await db.cartItem.update({ where: { id: item.id }, data: { qty: parsed.data.qty } });
  }
  return NextResponse.json(await cartShape(cart.id));
}
