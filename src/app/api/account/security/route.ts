import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, err, body } from "@/lib/api";
import { verifyPassword, hashPassword, currentSession, destroySession } from "@/lib/auth";
import { audit } from "@/lib/events";

export async function GET(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const cur = await currentSession();
  const sessions = await db.session.findMany({ where: { userId: g.user.id, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" } });
  return NextResponse.json({ sessions: sessions.map((s) => ({
    id: s.id, userAgent: s.userAgent, ip: s.ip, createdAt: s.createdAt, expiresAt: s.expiresAt,
    current: s.id === cur?.id })) });
}
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("change-password"), currentPassword: z.string().min(1), newPassword: z.string().min(8).max(100) }),
  z.object({ action: z.literal("revoke-session"), id: z.string() }),
  z.object({ action: z.literal("delete-account"), password: z.string().min(1) }),
  z.object({ action: z.literal("update-profile"), name: z.string().min(2).max(80) }),
]);
export async function POST(req: Request) {
  const g = await guard(req); if ("res" in g) return g.res;
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const d = parsed.data;
  if (d.action === "update-profile") {
    await db.user.update({ where: { id: g.user.id }, data: { name: d.name } });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "revoke-session") {
    await db.session.deleteMany({ where: { id: d.id, userId: g.user.id } });
    return NextResponse.json({ ok: true });
  }
  if (!(await verifyPassword(d.action === "change-password" ? d.currentPassword : d.password, g.user.passwordHash)))
    return err(401, "Current password is wrong");
  if (d.action === "change-password") {
    await db.user.update({ where: { id: g.user.id }, data: { passwordHash: await hashPassword(d.newPassword) } });
    const cur = await currentSession();
    await db.session.deleteMany({ where: { userId: g.user.id, id: { not: cur?.id ?? "" } } });
    await audit(g.user.id, "password.change", "user", g.user.id);
    return NextResponse.json({ ok: true });
  }
  // delete-account: anonymise + revoke everything; orders keep snapshots.
  await db.$transaction(async (tx) => {
    await tx.session.deleteMany({ where: { userId: g.user.id } });
    await tx.address.deleteMany({ where: { userId: g.user.id } });
    await tx.wishlistItem.deleteMany({ where: { userId: g.user.id } });
    await tx.user.update({ where: { id: g.user.id },
      data: { status: "deleted", name: "Deleted user", email: `deleted-${g.user.id}@deleted.local` } });
  });
  await audit(g.user.id, "account.delete", "user", g.user.id);
  await destroySession();
  return NextResponse.json({ ok: true });
}
