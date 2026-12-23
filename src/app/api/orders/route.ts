import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guard } from "@/lib/api";
export async function GET(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const orders = await db.order.findMany({ where: { customerId: g.user.id },
    include: { items: true, shipments: { include: { events: { orderBy: { createdAt: "asc" } } } } },
    orderBy: { createdAt: "desc" } });
  return NextResponse.json({ orders });
}
