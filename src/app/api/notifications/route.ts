import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guard } from "@/lib/api";
export async function GET(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const notifications = await db.notification.findMany({ where: { userId: g.user.id },
    orderBy: { createdAt: "desc" }, take: 50 });
  return NextResponse.json({ notifications, unread: notifications.filter((n) => !n.isRead).length });
}
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  await db.notification.updateMany({ where: { userId: g.user.id }, data: { isRead: true } });
  return NextResponse.json({ ok: true });
}
