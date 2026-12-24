import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { err, body } from "@/lib/api";
import { requireSeller, uniqueSlug } from "@/lib/roles";
import { slugify } from "@/lib/utils";
import { productInclude, productShape } from "@/lib/shop";
export async function GET(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const products = await db.product.findMany({ where: { sellerId: g.seller.id }, include: productInclude, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ products: products.map(productShape) });
}
const schema = z.object({
  name: z.string().min(2).max(150), description: z.string().max(2000).optional(),
  // Absolute URL, or an app-relative path from the upload endpoint / demo assets.
  imageUrl: z.string().url().or(z.string().regex(/^\/(api\/uploads|demo)\/[\w.-]+$/)).optional().or(z.literal("")),
  categoryId: z.string().optional(), brandId: z.string().optional(),
  pricePaise: z.number().int().positive(), mrpPaise: z.number().int().positive(),
  gstBps: z.number().int().min(0).max(2800).default(1800),
  sku: z.string().min(2).max(50), variantName: z.string().max(50).default("Default"),
});
export async function POST(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const d = parsed.data;
  if (await db.variant.findUnique({ where: { sku: d.sku } })) return err(409, "SKU already exists");
  const product = await db.product.create({ data: {
    sellerId: g.seller.id, name: d.name, slug: await uniqueSlug(slugify(d.name)),
    description: d.description ?? null, imageUrl: d.imageUrl || null,
    categoryId: d.categoryId || null, brandId: d.brandId || null,
    pricePaise: d.pricePaise, mrpPaise: Math.max(d.mrpPaise, d.pricePaise), gstBps: d.gstBps, status: "pending",
    variants: { create: { sku: d.sku, name: d.variantName } },
  }, include: productInclude });
  return NextResponse.json({ product: productShape(product) }, { status: 201 });
}
const patchSchema = z.object({ id: z.string(), name: z.string().min(2).max(150).optional(),
  description: z.string().max(2000).optional(), pricePaise: z.number().int().positive().optional(),
  mrpPaise: z.number().int().positive().optional() });
export async function PATCH(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const parsed = patchSchema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const { id, ...data } = parsed.data;
  const existing = await db.product.findFirst({ where: { id, sellerId: g.seller.id } });
  if (!existing) return err(404, "Product not found");
  // Editing an approved product sends it back for approval.
  const product = await db.product.update({ where: { id },
    data: { ...data, status: existing.status === "active" ? "pending" : existing.status }, include: productInclude });
  return NextResponse.json({ product: productShape(product) });
}
export async function DELETE(req: Request) {
  const g = await requireSeller(req); if ("res" in g) return g.res;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const existing = await db.product.findFirst({ where: { id, sellerId: g.seller.id } });
  if (!existing) return err(404, "Product not found");
  await db.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
