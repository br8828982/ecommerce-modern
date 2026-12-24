import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSetting } from "@/lib/events";
export async function GET() {
  const [banners, faqs] = await Promise.all([
    db.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" },
      include: { category: { select: { id: true, name: true, slug: true } } } }),
    db.faq.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const [freeShipAbovePaise, shippingPaise, storeName] = await Promise.all([
    getSetting("freeShipAbovePaise", "49900"), getSetting("shippingPaise", "4900"), getSetting("storeName", "My Store"),
  ]);
  return NextResponse.json({ banners, faqs, settings: {
    freeShipAbovePaise: parseInt(freeShipAbovePaise, 10) || 49900,
    shippingPaise: parseInt(shippingPaise, 10) || 4900, storeName } });
}
