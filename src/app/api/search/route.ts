import { NextResponse } from "next/server";
import { db } from "@/lib/db";
// Live search suggestions: server-side, limited, indexed columns only.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ results: [] });
  const products = await db.product.findMany({
    where: { status: "active", OR: [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
      { brand: { name: { contains: q, mode: "insensitive" } } },
    ]},
    select: { id: true, name: true, slug: true, pricePaise: true, mrpPaise: true, imageUrl: true,
      category: { select: { name: true } } },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }], take: 8,
  });
  return NextResponse.json({ results: products });
}
