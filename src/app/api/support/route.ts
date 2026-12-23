import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
export async function GET(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const tickets = await db.supportTicket.findMany({ where: { userId: g.user.id },
    include: { messages: { orderBy: { createdAt: "asc" } } }, orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ tickets });
}
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), subject: z.string().min(3).max(120),
    category: z.string().max(40).default("general"), message: z.string().min(3).max(2000) }),
  z.object({ action: z.literal("reply"), ticketId: z.string(), message: z.string().min(1).max(2000) }),
]);
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const d = parsed.data;
  if (d.action === "create") {
    const ticket = await db.supportTicket.create({ data: { userId: g.user.id, subject: d.subject, category: d.category,
      messages: { create: { authorId: g.user.id, body: d.message } } }, include: { messages: true } });
    return NextResponse.json({ ticket }, { status: 201 });
  }
  const ticket = await db.supportTicket.findFirst({ where: { id: d.ticketId, userId: g.user.id } });
  if (!ticket) return err(404, "Ticket not found");
  await db.ticketMessage.create({ data: { ticketId: ticket.id, authorId: g.user.id, body: d.message } });
  await db.supportTicket.update({ where: { id: ticket.id }, data: { status: "open" } });
  return NextResponse.json({ ok: true });
}
