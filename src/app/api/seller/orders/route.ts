import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { err, body } from "@/lib/api";
import { requireSeller } from "@/lib/roles";
export async function GET(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const items = await db.orderItem.findMany({ where: { sellerId: g.seller.id },
    include: { order: { include: { shipments: true } } }, orderBy: { id: "desc" } });
  return NextResponse.json({ items });
}
const schema = z.object({ itemId: z.string(),
  fulfilmentStatus: z.enum(["processing", "packed", "shipped", "out_for_delivery", "delivered"]) });
export async function PATCH(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, "Invalid status");
  const item = await db.orderItem.findFirst({ where: { id: parsed.data.itemId, sellerId: g.seller.id } });
  if (!item) return err(404, "Order item not found");
  await db.orderItem.update({ where: { id: item.id }, data: { fulfilmentStatus: parsed.data.fulfilmentStatus } });
  const all = await db.orderItem.findMany({ where: { orderId: item.orderId } });
  const rank: Record<string, number> = { pending: 0, processing: 1, packed: 2, shipped: 3, out_for_delivery: 4, delivered: 5 };
  const min = Math.min(...all.map((a) => rank[a.fulfilmentStatus] ?? 0));
  const target = Object.keys(rank).find((k) => rank[k] === min);
  if (target && min > 0) await db.order.update({ where: { id: item.orderId }, data: { status: target } });
  return NextResponse.json({ ok: true, orderStatus: target });
}
