import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { err, body, guard } from "@/lib/api";
import { requireSeller } from "@/lib/roles";
// Manual courier entry. Shiprocket auto-booking is awaiting credentials.
const schema = z.object({ orderId: z.string(), carrier: z.string().min(2).max(60), awb: z.string().max(60).optional() });
export async function POST(req: Request) {
  const asAdmin = (await guard(req, ["admin"])).user;
  let sellerId: string | null = null;
  if (!asAdmin) {
    const g = await requireSeller(req); if ("res" in g) return g.res;
    sellerId = g.seller.id;
  }
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const order = await db.order.findUnique({ where: { id: parsed.data.orderId }, include: { items: true } });
  if (!order) return err(404, "Order not found");
  if (sellerId && !order.items.some((i) => i.sellerId === sellerId)) return err(403, "Not your order");
  const shipment = await db.shipment.create({ data: {
    orderId: order.id, sellerId, carrier: parsed.data.carrier, awb: parsed.data.awb ?? null, status: "created",
    events: { create: { status: "created", message: "Shipment created" } },
  }, include: { events: true } });
  return NextResponse.json({ shipment }, { status: 201 });
}
const eventSchema = z.object({ shipmentId: z.string(),
  status: z.enum(["dispatched", "in_transit", "out_for_delivery", "delivered", "delivery_failed"]),
  location: z.string().max(100).optional(), message: z.string().max(200).optional() });
export async function PATCH(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const parsed = eventSchema.safeParse(await body(req));
  if (!parsed.success) return err(400, "Invalid tracking update");
  const shipment = await db.shipment.findUnique({ where: { id: parsed.data.shipmentId } });
  if (!shipment) return err(404, "Shipment not found");
  if (g.user.role !== "admin" && shipment.sellerId !== g.user.seller?.id) return err(403, "Not your shipment");
  await db.$transaction([
    db.shipment.update({ where: { id: shipment.id }, data: { status: parsed.data.status } }),
    db.shipmentEvent.create({ data: { shipmentId: shipment.id, status: parsed.data.status,
      location: parsed.data.location ?? null, message: parsed.data.message ?? parsed.data.status.replace(/_/g, " ") } }),
  ]);
  const map: Record<string, string> = { dispatched: "shipped", in_transit: "shipped", out_for_delivery: "out_for_delivery", delivered: "delivered" };
  if (map[parsed.data.status]) await db.order.update({ where: { id: shipment.orderId }, data: { status: map[parsed.data.status] } });
  return NextResponse.json({ ok: true });
}
