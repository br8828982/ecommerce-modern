import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
const schema = z.object({ businessName: z.string().min(2).max(100), gstin: z.string().max(15).optional(),
  pan: z.string().max(10).optional(), storeDescription: z.string().max(500).optional() });
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  if (g.user.seller) return err(409, "You already have a seller application/account");
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const seller = await db.seller.create({ data: { userId: g.user.id, ...parsed.data, gstin: parsed.data.gstin ?? null, pan: parsed.data.pan ?? null, storeDescription: parsed.data.storeDescription ?? null } });
  return NextResponse.json({ seller }, { status: 201 });
}
