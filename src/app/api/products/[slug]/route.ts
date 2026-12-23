import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { err } from "@/lib/api";
import { productInclude, productShape } from "@/lib/shop";
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.product.findFirst({ where: { slug, status: "active" }, include: productInclude });
  if (!product) return err(404, "Product not found");
  return NextResponse.json({ product: productShape(product) });
}
