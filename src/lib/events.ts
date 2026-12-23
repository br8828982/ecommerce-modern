import { db } from "./db";
export async function audit(actorId: string | null, action: string, entity: string, entityId?: string, details?: string) {
  try { await db.auditLog.create({ data: { actorId, action, entity, entityId: entityId ?? null, details: details ?? null } }); } catch {}
}
export async function notify(userId: string, title: string, body: string) {
  try { await db.notification.create({ data: { userId, title, body } }); } catch {}
}
export async function getSetting(key: string, fallback: string) {
  const s = await db.setting.findUnique({ where: { key } });
  return s?.value ?? fallback;
}
export async function commissionBps(sellerId: string) {
  const seller = await db.seller.findUnique({ where: { id: sellerId } });
  if (seller?.commissionBps != null) return seller.commissionBps;
  return parseInt(await getSetting("commissionBps", "1000"), 10) || 1000;
}
