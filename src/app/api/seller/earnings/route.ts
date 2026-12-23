import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guard, err } from "@/lib/api";
export async function GET(req: Request) {
  const g = await guard(req, ["seller", "admin"]); if ("res" in g) return g.res;
  const seller = g.user.seller;
  if (!seller) return err(404, "No seller account");
  const [ledger, settlements, payable] = await Promise.all([
    db.ledgerEntry.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.settlement.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: "desc" } }),
    db.ledgerEntry.aggregate({ _sum: { amountPaise: true },
      where: { sellerId: seller.id, type: "seller_payable", settlementId: null } }),
  ]);
  return NextResponse.json({ ledger, settlements, payablePaise: payable._sum.amountPaise ?? 0 });
}
