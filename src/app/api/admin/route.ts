import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
import { slugify } from "@/lib/utils";
import { productInclude, productShape } from "@/lib/shop";
import { audit, notify } from "@/lib/events";

// Super-admin API. GET ?view=dashboard|products|sellers|orders|customers|coupons|warehouses|catalogue
export async function GET(req: Request) {
  const g = await guard(req, ["admin"]); if ("res" in g) return g.res;
  const view = new URL(req.url).searchParams.get("view") ?? "dashboard";
  switch (view) {
    case "counts": {
      // Pending/attention counts for tab badges + dashboard "needs attention".
      const [orders, products, sellers, reviews, returns, support, customers] = await Promise.all([
        db.order.count({ where: { status: { in: ["confirmed", "processing", "packed"] } } }),
        db.product.count({ where: { status: "pending" } }),
        db.seller.count({ where: { status: "pending" } }),
        db.review.count({ where: { status: "pending" } }),
        db.returnRequest.count({ where: { status: "requested" } }),
        db.supportTicket.count({ where: { status: "open" } }),
        // New customers: registered in the last 24 hours.
        db.user.count({ where: { role: "customer", createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
      ]);
      return NextResponse.json({ counts: { orders, products, sellers, reviews, returns, support, customers } });
    }
    case "products": {
      const products = await db.product.findMany({ include: productInclude, orderBy: { createdAt: "desc" } });
      return NextResponse.json({ products: products.map(productShape) });
    }
    case "sellers":
      return NextResponse.json({ sellers: await db.seller.findMany({ include: { user: { select: { email: true, name: true } } }, orderBy: { createdAt: "desc" } }) });
    case "orders":
      return NextResponse.json({ orders: await db.order.findMany({ include: { items: true, shipments: true }, orderBy: { createdAt: "desc" }, take: 100 }) });
    case "customers": {
      const users = await db.user.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { orders: true } } } });
      return NextResponse.json({ customers: users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, orders: u._count.orders })) });
    }
    case "coupons":
      return NextResponse.json({ coupons: await db.coupon.findMany({ orderBy: { code: "asc" } }) });
    case "warehouses":
      return NextResponse.json({ warehouses: await db.warehouse.findMany({ orderBy: { name: "asc" } }) });
    case "catalogue": {
      const [categories, brands] = await Promise.all([db.category.findMany({ orderBy: { name: "asc" } }), db.brand.findMany({ orderBy: { name: "asc" } })]);
      return NextResponse.json({ categories, brands });
    }
    case "returns":
      return NextResponse.json({ returns: await db.returnRequest.findMany({
        include: { order: { select: { orderNumber: true } }, orderItem: { select: { productName: true, lineTotalPaise: true, sellerId: true } },
          user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 100 }) });
    case "support":
      return NextResponse.json({ tickets: await db.supportTicket.findMany({
        include: { user: { select: { name: true, email: true } }, messages: { orderBy: { createdAt: "asc" } } },
        orderBy: { updatedAt: "desc" }, take: 100 }) });
    case "content": {
      const [banners, faqs] = await Promise.all([db.banner.findMany({ orderBy: { sortOrder: "asc" },
        include: { category: { select: { id: true, name: true, slug: true } } } }),
        db.faq.findMany({ orderBy: { sortOrder: "asc" } })]);
      return NextResponse.json({ banners, faqs });
    }
    case "finance": {
      const [ledger, settlements, sellers] = await Promise.all([
        db.ledgerEntry.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
        db.settlement.findMany({ include: { seller: { select: { businessName: true } } }, orderBy: { createdAt: "desc" } }),
        db.seller.findMany({ select: { id: true, businessName: true } }),
      ]);
      return NextResponse.json({ ledger, settlements, sellers });
    }
    case "reviews":
      return NextResponse.json({ reviews: await db.review.findMany({
        include: { user: { select: { name: true, email: true } },
          product: { select: { name: true, slug: true } } },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 }) });
    case "audit":
      return NextResponse.json({ audit: await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 }) });
    case "settings":
      return NextResponse.json({ settings: await db.setting.findMany() });
    default: {
      const [orders, revenue, products, sellers, customers, recent] = await Promise.all([
        db.order.count(), db.order.aggregate({ _sum: { totalPaise: true }, where: { status: { not: "cancelled" } } }),
        db.product.count(), db.seller.count(), db.user.count({ where: { role: "customer" } }),
        db.order.findMany({ include: { items: true }, orderBy: { createdAt: "desc" }, take: 8 }),
      ]);
      return NextResponse.json({ stats: { orders, revenuePaise: revenue._sum.totalPaise ?? 0, products, sellers, customers }, recentOrders: recent });
    }
  }
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("product-status"), id: z.string(), status: z.enum(["active", "rejected", "pending"]) }),
  z.object({ action: z.literal("seller-status"), id: z.string(), status: z.enum(["approved", "rejected", "suspended", "pending"]) }),
  z.object({ action: z.literal("order-status"), id: z.string(), status: z.string().min(2).max(30) }),
  z.object({ action: z.literal("collect-cod"), id: z.string() }),
  z.object({ action: z.literal("category"), name: z.string().min(2).max(60) }),
  z.object({ action: z.literal("brand"), name: z.string().min(2).max(60) }),
  z.object({ action: z.literal("coupon"), code: z.string().min(3).max(30), percentOff: z.number().int().min(1).max(90),
    maxOffPaise: z.number().int().positive().optional(), minOrderPaise: z.number().int().min(0).default(0) }),
  z.object({ action: z.literal("return-status"), id: z.string(),
    status: z.enum(["approved", "rejected", "picked_up", "completed"]) }),
  z.object({ action: z.literal("ticket-reply"), id: z.string(), message: z.string().min(1).max(2000) }),
  z.object({ action: z.literal("ticket-close"), id: z.string() }),
  z.object({ action: z.literal("banner"), title: z.string().min(2).max(120), subtitle: z.string().max(200).optional(), linkUrl: z.string().max(500).optional(), imageUrl: z.string().max(500).optional(), categoryId: z.string().max(60).nullable().optional() }),
  z.object({ action: z.literal("banner-delete"), id: z.string() }),
  z.object({ action: z.literal("banner-toggle"), id: z.string() }),
  z.object({ action: z.literal("faq"), question: z.string().min(3).max(200), answer: z.string().min(3).max(1000) }),
  z.object({ action: z.literal("faq-toggle"), id: z.string() }),
  z.object({ action: z.literal("settlement-create"), sellerId: z.string() }),
  z.object({ action: z.literal("settlement-pay"), id: z.string(), reference: z.string().max(80).optional() }),
  z.object({ action: z.literal("setting"), key: z.string().min(2).max(40), value: z.string().max(120) }),
  z.object({ action: z.literal("review-status"), id: z.string(), status: z.enum(["approved", "rejected", "pending"]) }),
  z.object({ action: z.literal("warehouse"), code: z.string().min(2).max(30), name: z.string().min(2).max(80),
    city: z.string().max(60).optional(), state: z.string().max(60).optional(), pincode: z.string().max(6).optional() }),
]);
export async function POST(req: Request) {
  const g = await guard(req, ["admin"]); if ("res" in g) return g.res;
  const parsed = actionSchema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const d = parsed.data;
  switch (d.action) {
    case "product-status":
      await db.product.update({ where: { id: d.id }, data: { status: d.status } }); break;
    case "seller-status": {
      const seller = await db.seller.update({ where: { id: d.id },
        data: { status: d.status, kycStatus: d.status === "approved" ? "verified" : undefined } });
      if (d.status === "approved")
        await db.user.updateMany({ where: { id: seller.userId, role: "customer" }, data: { role: "seller" } });
      break;
    }
    case "order-status":
      await db.order.update({ where: { id: d.id }, data: { status: d.status } }); break;
    case "collect-cod":
      await db.order.update({ where: { id: d.id }, data: { paymentStatus: "paid" } }); break;
    case "category":
      await db.category.create({ data: { name: d.name, slug: slugify(d.name) } }); break;
    case "brand":
      await db.brand.create({ data: { name: d.name, slug: slugify(d.name) } }); break;
    case "coupon":
      await db.coupon.create({ data: { code: d.code.toUpperCase(), percentOff: d.percentOff,
        maxOffPaise: d.maxOffPaise ?? null, minOrderPaise: d.minOrderPaise } }); break;
    case "return-status": {
      const ret = await db.returnRequest.findUnique({ where: { id: d.id }, include: { orderItem: true, order: true } });
      if (!ret) return err(404, "Return not found");
      const refund = d.status === "completed" ? ret.orderItem.lineTotalPaise : ret.refundPaise;
      await db.returnRequest.update({ where: { id: d.id }, data: { status: d.status, refundPaise: refund } });
      if (d.status === "completed") {
        await db.ledgerEntry.create({ data: { sellerId: ret.orderItem.sellerId, orderId: ret.orderId,
          type: "refund", amountPaise: -ret.orderItem.lineTotalPaise, description: `Return refund ${ret.orderItem.productName}` } });
        await db.ledgerEntry.create({ data: { sellerId: ret.orderItem.sellerId, orderId: ret.orderId,
          type: "seller_payable", amountPaise: -ret.orderItem.lineTotalPaise, description: "Return clawback" } });
      }
      await notify(ret.userId, "Return update", `Your return for ${ret.orderItem.productName} is now ${d.status.replace(/_/g, " ")}.`);
      break;
    }
    case "ticket-reply": {
      const ticket = await db.supportTicket.findUnique({ where: { id: d.id } });
      if (!ticket) return err(404, "Ticket not found");
      await db.ticketMessage.create({ data: { ticketId: d.id, authorId: g.user.id, isAdmin: true, body: d.message } });
      await db.supportTicket.update({ where: { id: d.id }, data: { status: "answered" } });
      await notify(ticket.userId, "Support reply", `New reply on "${ticket.subject}".`);
      break;
    }
    case "ticket-close":
      await db.supportTicket.update({ where: { id: d.id }, data: { status: "closed" } }); break;
    case "banner": {
      if (d.categoryId && !(await db.category.findUnique({ where: { id: d.categoryId } })))
        return err(400, "Category not found");
      await db.banner.create({ data: { title: d.title, subtitle: d.subtitle ?? null, linkUrl: d.linkUrl ?? null, imageUrl: d.imageUrl ?? null, categoryId: d.categoryId ?? null } });
      break;
    }
    case "banner-delete":
      await db.banner.delete({ where: { id: d.id } }).catch(() => {}); break;
    case "banner-toggle": {
      const b = await db.banner.findUnique({ where: { id: d.id } });
      if (b) await db.banner.update({ where: { id: d.id }, data: { isActive: !b.isActive } });
      break;
    }
    case "faq":
      await db.faq.create({ data: { question: d.question, answer: d.answer } }); break;
    case "faq-toggle": {
      const f = await db.faq.findUnique({ where: { id: d.id } });
      if (f) await db.faq.update({ where: { id: d.id }, data: { isActive: !f.isActive } });
      break;
    }
    case "settlement-create": {
      const unpaid = await db.ledgerEntry.findMany({ where: { sellerId: d.sellerId, type: "seller_payable", settlementId: null } });
      const amount = unpaid.reduce((s, e) => s + e.amountPaise, 0);
      if (!unpaid.length || amount <= 0) return err(400, "No unpaid seller payable for this seller");
      const settlement = await db.settlement.create({ data: { sellerId: d.sellerId, amountPaise: amount } });
      await db.ledgerEntry.updateMany({ where: { id: { in: unpaid.map((e) => e.id) } }, data: { settlementId: settlement.id } });
      break;
    }
    case "settlement-pay": {
      const settlement = await db.settlement.update({ where: { id: d.id },
        data: { status: "paid", paidAt: new Date(), reference: d.reference ?? null } });
      await db.ledgerEntry.create({ data: { sellerId: settlement.sellerId, type: "payout",
        amountPaise: -settlement.amountPaise, description: `Settlement paid ${d.reference ?? ""}`.trim(), settlementId: settlement.id } });
      break;
    }
    case "setting":
      await db.setting.upsert({ where: { key: d.key }, update: { value: d.value }, create: { key: d.key, value: d.value } }); break;
    case "review-status": {
      const review = await db.review.findUnique({ where: { id: d.id },
        include: { product: { select: { name: true } } } });
      if (!review) return err(404, "Review not found");
      await db.review.update({ where: { id: d.id }, data: { status: d.status } });
      await audit(g.user.id, "review.moderate", "review", d.id, `${review.status} -> ${d.status}`);
      if (d.status !== "pending")
        await notify(review.userId, "Review update",
          `Your review for ${review.product.name} was ${d.status}.`);
      break;
    }
    case "warehouse":
      await db.warehouse.create({ data: { code: d.code, name: d.name, city: d.city ?? null, state: d.state ?? null, pincode: d.pincode ?? null } }); break;
  }
  await audit(g.user.id, d.action, "admin", "id" in d ? String((d as any).id) : undefined);
  return NextResponse.json({ ok: true });
}
