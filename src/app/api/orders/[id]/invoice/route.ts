import { db } from "@/lib/db";
import { guard, err } from "@/lib/api";
import { money } from "@/lib/utils";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(req); if ("res" in g) return g.res;
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order || (g.user.role !== "admin" && order.customerId !== g.user.id)) return err(404, "Order not found");
  const addr = JSON.parse(order.addressJson);
  const rows = order.items.map((i) => `<tr><td>${esc(i.productName)}<br><small>${esc(i.sku)}</small></td>
    <td>${i.qty}</td><td>${money(i.unitPricePaise)}</td><td>${money(i.lineTaxPaise)}</td><td>${money(i.lineTotalPaise)}</td></tr>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${order.orderNumber}</title>
  <style>body{font-family:system-ui;margin:40px;color:#111}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left}.r{text-align:right}</style></head>
  <body><h1>Tax Invoice</h1><p><b>${order.orderNumber}</b> · ${new Date(order.createdAt).toLocaleString("en-IN")}</p>
  <p><b>Billed to:</b> ${esc(order.customerName)}<br>${esc(addr.line1)}, ${esc(addr.city)}, ${esc(addr.state)} — ${esc(addr.pincode)}<br>${esc(order.phone)} · ${esc(order.email)}</p>
  <table><tr><th>Item</th><th>Qty</th><th>Price</th><th>GST included</th><th>Total</th></tr>${rows}</table>
  <p class="r">Subtotal: ${money(order.subtotalPaise)}<br>Discount: −${money(order.discountPaise)}<br>
  GST breakup (included): ${money(order.taxPaise)}<br>Shipping: ${money(order.shippingPaise)}<br>
  <b>Grand total: ${money(order.totalPaise)}</b><br>Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})</p>
  <script>window.print()</script></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
