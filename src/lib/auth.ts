import { cookies } from "next/headers";
import { randomBytes, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: string, req?: Request) {
  const token = randomBytes(32).toString("hex");
  await db.session.create({ data: { tokenHash: sha(token), userId, expiresAt: new Date(Date.now() + 30 * 864e5), userAgent: req?.headers.get("user-agent")?.slice(0, 300) ?? null, ip: req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null } });
  const c = await cookies();
  c.set("session", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 86400, secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE === "1" });
}
export async function destroySession() {
  const c = await cookies();
  const token = c.get("session")?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha(token) } });
  c.delete("session");
}
export async function currentUser() {
  const c = await cookies();
  const token = c.get("session")?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { tokenHash: sha(token) }, include: { user: { include: { seller: true } } } });
  if (!s || s.expiresAt < new Date() || s.user.status !== "active") return null;
  return s.user;
}
export function publicUser(u: { id: string; email: string; name: string; role: string; seller?: { id: string; businessName: string; status: string } | null }) {
  return { id: u.id, email: u.email, name: u.name, role: u.role,
    seller: u.seller ? { id: u.seller.id, businessName: u.seller.businessName, status: u.seller.status } : null };
}
// CSRF defence for mutations: SameSite=Lax cookie + Origin/Host match.
export function originOk(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.get("host"); } catch { return false; }
}

export async function currentSession() {
  const c = await cookies();
  const token = c.get("session")?.value;
  if (!token) return null;
  return db.session.findUnique({ where: { tokenHash: sha(token) } });
}
export const hashToken = sha;
