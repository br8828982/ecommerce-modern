import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
import { notify } from "@/lib/events";
export async function GET(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const returns = await db.returnRequest.findMany({ where: { userId: g.user.id },
    include: { order: { select: { orderNumber: true } }, orderItem: { select: { productName: true, qty: true, lineTotalPaise: true } } },
    orderBy: { createdAt: "desc" } });
  return NextResponse.json({ returns });
}
const schema = z.object({ orderItemId: z.string(), reason: z.string().min(2).max(60), details: z.string().max(500).optional() });
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const item = await db.orderItem.findUnique({ where: { id: parsed.data.orderItemId }, include: { order: true } });
  if (!item || item.order.customerId !== g.user.id) return err(404, "Order item not found");
  if (await db.returnRequest.findFirst({ where: { orderItemId: item.id, status: { notIn: ["rejected"] } } }))
    return err(409, "A return is already open for this item");
  const ret = await db.returnRequest.create({ data: { orderId: item.orderId, orderItemId: item.id,
    userId: g.user.id, reason: parsed.data.reason, details: parsed.data.details ?? null } });
  await notify(g.user.id, "Return requested", `Return for ${item.productName} (${item.order.orderNumber}) is under review.`);
  return NextResponse.json({ return: ret }, { status: 201 });
}
