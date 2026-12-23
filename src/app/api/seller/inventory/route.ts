import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { err, body } from "@/lib/api";
import { requireSeller } from "@/lib/roles";
export async function GET(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const [variants, warehouses] = await Promise.all([
    db.variant.findMany({ where: { product: { sellerId: g.seller.id } },
      include: { product: { select: { name: true } }, inventory: { include: { warehouse: true } } } }),
    db.warehouse.findMany({ where: { isActive: true } }),
  ]);
  return NextResponse.json({ variants, warehouses });
}
const schema = z.object({ variantId: z.string(), warehouseId: z.string(), onHand: z.number().int().min(0) });
export async function POST(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, "Invalid stock update");
  const variant = await db.variant.findFirst({ where: { id: parsed.data.variantId, product: { sellerId: g.seller.id } } });
  if (!variant) return err(404, "Variant not found");
  const inv = await db.inventory.upsert({
    where: { variantId_warehouseId: { variantId: parsed.data.variantId, warehouseId: parsed.data.warehouseId } },
    create: parsed.data, update: { onHand: parsed.data.onHand },
  });
  if (inv.onHand < inv.reserved) return err(400, "On-hand cannot go below reserved stock");
  return NextResponse.json({ inventory: inv });
}
