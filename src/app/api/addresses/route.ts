import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
export async function GET(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const addresses = await db.address.findMany({ where: { userId: g.user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });
  return NextResponse.json({ addresses });
}
const schema = z.object({ label: z.string().max(30).default("Home"), name: z.string().min(2), phone: z.string().regex(/^[6-9]\d{9}$/),
  line1: z.string().min(3), line2: z.string().optional(), city: z.string().min(2), state: z.string().min(2),
  pincode: z.string().regex(/^\d{6}$/), isDefault: z.boolean().default(false) });
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  if (parsed.data.isDefault) await db.address.updateMany({ where: { userId: g.user.id }, data: { isDefault: false } });
  const address = await db.address.create({ data: { ...parsed.data, line2: parsed.data.line2 ?? null, userId: g.user.id } });
  return NextResponse.json({ address }, { status: 201 });
}
export async function PATCH(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const { id } = await body(req);
  const addr = await db.address.findFirst({ where: { id, userId: g.user.id } });
  if (!addr) return err(404, "Address not found");
  await db.$transaction([
    db.address.updateMany({ where: { userId: g.user.id }, data: { isDefault: false } }),
    db.address.update({ where: { id }, data: { isDefault: true } }),
  ]);
  return NextResponse.json({ ok: true });
}
