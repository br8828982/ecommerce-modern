import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
import { productInclude, productShape } from "@/lib/shop";
export async function GET(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const items = await db.wishlistItem.findMany({ where: { userId: g.user.id },
    include: { product: { include: productInclude } }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ products: items.map((i) => productShape(i.product)) });
}
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const parsed = z.object({ productId: z.string().min(1) }).safeParse(await body(req));
  if (!parsed.success) return err(400, "Invalid product");
  const existing = await db.wishlistItem.findUnique({ where: { userId_productId: { userId: g.user.id, productId: parsed.data.productId } } });
  if (existing) { await db.wishlistItem.delete({ where: { id: existing.id } }); return NextResponse.json({ wishlisted: false }); }
  await db.wishlistItem.create({ data: { userId: g.user.id, productId: parsed.data.productId } });
  return NextResponse.json({ wishlisted: true });
}
