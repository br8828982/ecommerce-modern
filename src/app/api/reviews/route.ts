import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
import { currentUser } from "@/lib/auth";

// Public: only admin-approved reviews. A logged-in customer also sees
// the moderation state of their own review (pending/rejected).
export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get("productId") ?? "";
  const reviews = await db.review.findMany({ where: { productId, status: "approved" },
    include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 50 });
  const agg = await db.review.aggregate({ where: { productId, status: "approved" },
    _avg: { rating: true }, _count: true });
  const user = await currentUser().catch(() => null);
  const mine = user ? await db.review.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
    select: { id: true, rating: true, title: true, body: true, status: true, createdAt: true } }) : null;
  return NextResponse.json({ reviews, average: agg._avg.rating, count: agg._count, mine });
}
const schema = z.object({ productId: z.string(), rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(), body: z.string().max(1000).optional() });
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const d = parsed.data;
  const delivered = await db.orderItem.findFirst({ where: { order: { customerId: g.user.id, status: "delivered" },
    variant: { productId: d.productId } } });
  if (!delivered) return err(403, "Only verified purchasers who received this product can review it");
  // New and edited reviews go back to pending: an admin must approve
  // before they appear publicly.
  const review = await db.review.upsert({
    where: { userId_productId: { userId: g.user.id, productId: d.productId } },
    update: { rating: d.rating, title: d.title ?? null, body: d.body ?? null, status: "pending" },
    create: { userId: g.user.id, productId: d.productId, rating: d.rating, title: d.title ?? null, body: d.body ?? null, status: "pending" } });
  return NextResponse.json({ review, message: "Review submitted. It will appear after admin approval." }, { status: 201 });
}
