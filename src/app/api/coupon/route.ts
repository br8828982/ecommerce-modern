import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
const Body = z.object({ code: z.string().min(1).max(30), subtotalPaise: z.number().int().nonnegative() });
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { message: "Enter a coupon code" } }, { status: 400 });
  const { code, subtotalPaise } = parsed.data;
  const coupon = await db.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!coupon || !coupon.isActive)
    return NextResponse.json({ error: { message: "Invalid coupon code" } }, { status: 400 });
  if (subtotalPaise < coupon.minOrderPaise)
    return NextResponse.json({ error: { message: "Coupon minimum order not met" } }, { status: 400 });
  let discountPaise = Math.floor(subtotalPaise * coupon.percentOff / 100);
  if (coupon.maxOffPaise) discountPaise = Math.min(discountPaise, coupon.maxOffPaise);
  return NextResponse.json({ code: coupon.code, percentOff: coupon.percentOff, discountPaise });
}
