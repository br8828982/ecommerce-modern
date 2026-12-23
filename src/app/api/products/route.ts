import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { productInclude, productShape } from "@/lib/shop";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const search = q.get("search")?.trim() || undefined;
  const category = q.get("category") || undefined;
  const brand = q.get("brand") || undefined;
  const min = q.get("min") ? Math.round(parseFloat(q.get("min")!) * 100) : undefined;
  const max = q.get("max") ? Math.round(parseFloat(q.get("max")!) * 100) : undefined;
  const sort = q.get("sort") ?? "featured";
  const inStock = q.get("stock") === "1";
  const orderBy = sort === "price-asc" ? [{ pricePaise: "asc" as const }]
    : sort === "price-desc" ? [{ pricePaise: "desc" as const }]
    : sort === "newest" ? [{ createdAt: "desc" as const }]
    : [{ featured: "desc" as const }, { createdAt: "desc" as const }];
  const products = await db.product.findMany({
    where: { status: "active",
      ...(search ? { OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { description: { contains: search, mode: "insensitive" as const } },
        { category: { name: { contains: search, mode: "insensitive" as const } } },
        { brand: { name: { contains: search, mode: "insensitive" as const } } },
      ]} : {}),
      ...(category ? { category: { slug: category } } : {}),
      ...(brand ? { brand: { slug: brand } } : {}),
      ...(min != null || max != null ? { pricePaise: { ...(min != null ? { gte: min } : {}), ...(max != null ? { lte: max } : {}) } } : {}),
      ...(inStock ? { variants: { some: { inventory: { some: { onHand: { gt: 0 } } } } } } : {}),
    },
    include: productInclude, orderBy, take: 60,
  });
  const shaped = products.map(productShape).filter((p: any) => !inStock || p.stock > 0);
  return NextResponse.json({ products: shaped });
}
