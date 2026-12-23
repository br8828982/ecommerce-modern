import { NextResponse } from "next/server";
import { db } from "./db";
import { guard, err } from "./api";
type Seller = NonNullable<NonNullable<Awaited<ReturnType<typeof guard>>["user"]>["seller"]>;
type User = NonNullable<Awaited<ReturnType<typeof guard>>["user"]>;
export type SellerResult = { res: NextResponse; user?: undefined; seller?: undefined }
  | { res?: undefined; user: User; seller: Seller };
export async function requireSeller(req: Request): Promise<SellerResult> {
  const g = await guard(req);
  if (g.res) return { res: g.res };
  if (!g.user.seller || g.user.seller.status !== "approved")
    return { res: err(403, "Approved seller account required") };
  return { user: g.user, seller: g.user.seller };
}
export async function uniqueSlug(base: string) {
  let slug = base || "product"; let n = 1;
  while (await db.product.findUnique({ where: { slug } })) slug = `${base}-${++n}`;
  return slug;
}
