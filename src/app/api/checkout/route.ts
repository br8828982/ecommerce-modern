import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { getCart, cartShape } from "@/lib/shop";
import { currentUser, originOk } from "@/lib/auth";
import { err, body } from "@/lib/api";
import { audit, notify, getSetting, commissionBps } from "@/lib/events";

const addressSchema = z.object({
  label: z.string().max(30).optional(), name: z.string().min(2).max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  line1: z.string().min(3).max(200), line2: z.string().max(200).optional(),
  city: z.string().min(2).max(60), state: z.string().min(2).max(60),
  pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
});
const schema = z.object({
  paymentMethod: z.enum(["cod", "razorpay"]).default("cod"),
  email: z.string().email().optional(),
  couponCode: z.string().max(30).optional(),
  addressId: z.string().optional(),
  address: addressSchema.optional(),
  saveAddress: z.boolean().default(true),
});
export async function POST(req: Request) {
  if (!originOk(req)) return err(403, "Bad origin");
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const d = parsed.data;
  if (d.paymentMethod === "razorpay")
    return err(503, "Razorpay is awaiting credentials; online payment is not operational yet. Use Cash on Delivery.");
  const user = await currentUser();
  const email = user?.email ?? d.email;
  if (!email) return err(400, "Email is required for guest checkout");
  // Address: saved (own) or inline. Inline address of a logged-in customer
  // is auto-saved to their address book (default if first), like Amazon/Flipkart.
  let address: z.infer<typeof addressSchema>;
  if (d.addressId) {
    if (!user) return err(401, "Login required to use a saved address");
    const saved = await db.address.findFirst({ where: { id: d.addressId, userId: user.id } });
    if (!saved) return err(404, "Saved address not found");
    address = { label: saved.label, name: saved.name, phone: saved.phone, line1: saved.line1, line2: saved.line2 ?? undefined, city: saved.city, state: saved.state, pincode: saved.pincode };
  } else if (d.address) address = d.address;
  else return err(400, "Address is required");

  const cart = await getCart(false);
  if (!cart) return err(400, "Cart is empty");
  const shape = await cartShape(cart.id);
  if (!shape.items.length) return err(400, "Cart is empty");

  let discount = 0; let coupon = null;
  if (d.couponCode) {
    coupon = await db.coupon.findUnique({ where: { code: d.couponCode.toUpperCase() } });
    if (!coupon || !coupon.isActive) return err(400, "Invalid coupon");
    if (shape.subtotalPaise < coupon.minOrderPaise) return err(400, "Coupon minimum order not met");
    discount = Math.floor(shape.subtotalPaise * coupon.percentOff / 100);
    if (coupon.maxOffPaise) discount = Math.min(discount, coupon.maxOffPaise);
  }
  const freeAbove = parseInt(await getSetting("freeShipAbovePaise", "49900"), 10);
  const shipFee = parseInt(await getSetting("shippingPaise", "4900"), 10);
  const shipping = shape.subtotalPaise - discount >= freeAbove ? 0 : shipFee;

  try {
    const order = await db.$transaction(async (tx) => {
      let tax = 0;
      const itemsData = [];
      for (const item of shape.items) {
        const variant = await tx.variant.findUnique({ where: { id: item.variantId }, include: { product: true, inventory: true } });
        if (!variant || variant.product.status !== "active") throw new Error("A product in your cart is no longer available");
        // Atomic stock reservation: decrement onHand only if enough available.
        let remaining = item.qty;
        for (const inv of variant.inventory) {
          if (!remaining) break;
          const avail = inv.onHand - inv.reserved;
          const take = Math.min(avail, remaining);
          if (take <= 0) continue;
          const res = await tx.inventory.updateMany({
            where: { id: inv.id, onHand: { gte: inv.reserved + take } },
            data: { reserved: { increment: take } },
          });
          if (res.count) remaining -= take;
        }
        if (remaining > 0) throw new Error(`Only limited stock left for ${item.name}`);
        const lineTax = Math.round(item.lineTotalPaise * variant.product.gstBps / (10000 + variant.product.gstBps));
        tax += lineTax;
        itemsData.push({ variantId: item.variantId, sellerId: variant.product.sellerId, productName: item.name,
          sku: item.sku, qty: item.qty, unitPricePaise: item.pricePaise, lineTaxPaise: lineTax, lineTotalPaise: item.lineTotalPaise,
          commissionBps: await commissionBps(variant.product.sellerId) });
      }
      const order = await tx.order.create({ data: {
        orderNumber: "ORD-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + randomBytes(3).toString("hex").toUpperCase(),
        customerId: user?.id ?? null, email, phone: address.phone, customerName: address.name,
        addressJson: JSON.stringify(address), status: "confirmed", paymentMethod: "cod", paymentStatus: "pending",
        subtotalPaise: shape.subtotalPaise, discountPaise: discount, taxPaise: tax, shippingPaise: shipping,
        totalPaise: shape.subtotalPaise - discount + shipping, couponCode: coupon?.code ?? null,
        items: { create: itemsData },
      }, include: { items: true } });
      // Append-only finance ledger: sale, commission, seller payable, tax, shipping.
      for (const i of order.items) {
        const commission = Math.round(i.lineTotalPaise * i.commissionBps / 10000);
        await tx.ledgerEntry.createMany({ data: [
          { sellerId: i.sellerId, orderId: order.id, type: "sale", amountPaise: i.lineTotalPaise, description: i.productName },
          { sellerId: i.sellerId, orderId: order.id, type: "commission", amountPaise: -commission, description: `Commission ${i.commissionBps / 100}%` },
          { sellerId: i.sellerId, orderId: order.id, type: "seller_payable", amountPaise: i.lineTotalPaise - commission, description: "Payable to seller" },
        ]});
      }
      await tx.ledgerEntry.createMany({ data: [
        { orderId: order.id, type: "tax", amountPaise: tax, description: "GST included in prices" },
        ...(shipping ? [{ orderId: order.id, type: "shipping", amountPaise: shipping, description: "Shipping charged" }] : []),
        ...(discount ? [{ orderId: order.id, type: "refund", amountPaise: -discount, description: `Coupon ${coupon?.code}` }] : []),
      ]});
      if (coupon) await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      if (user && d.address && d.saveAddress) {
        const count = await tx.address.count({ where: { userId: user.id } });
        await tx.address.create({ data: { userId: user.id, label: address.label ?? "Home", name: address.name,
          phone: address.phone, line1: address.line1, line2: address.line2 ?? null, city: address.city,
          state: address.state, pincode: address.pincode, isDefault: count === 0 } });
      }
      return order;
    });
    if (user) await notify(user.id, "Order placed", `Order ${order.orderNumber} confirmed. Total ${"₹" + (order.totalPaise / 100).toFixed(2)} (COD).`);
    await audit(user?.id ?? null, "order.create", "order", order.id, order.orderNumber);
    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    return err(400, e instanceof Error ? e.message : "Checkout failed");
  }
}
