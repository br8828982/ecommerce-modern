import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guard, err } from "@/lib/api";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(req); if ("res" in g) return g.res;
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id },
    include: { items: true, shipments: { include: { events: { orderBy: { createdAt: "asc" } } } } } });
  if (!order) return err(404, "Order not found");
  const isOwner = order.customerId === g.user.id;
  const isSeller = g.user.seller && order.items.some((i) => i.sellerId === g.user.seller!.id);
  if (!isOwner && !isSeller && g.user.role !== "admin") return err(403, "Not allowed");
  return NextResponse.json({ order });
}
