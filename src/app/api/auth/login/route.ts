import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifyPassword, createSession, publicUser, originOk } from "@/lib/auth";
import { err, body } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
const schema = z.object({ email: z.string().email(), password: z.string().min(1).max(100) });
export async function POST(req: Request) {
  if (!originOk(req)) return err(403, "Bad origin");
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, "Invalid email or password");
  const email = parsed.data.email.toLowerCase();
  if (!rateLimit("login:" + email, 10, 900e3)) return err(429, "Too many login attempts, try later");
  const user = await db.user.findUnique({ where: { email }, include: { seller: true } });
  if (!user || user.status !== "active" || !(await verifyPassword(parsed.data.password, user.passwordHash)))
    return err(401, "Invalid email or password");
  await createSession(user.id, req);
  return NextResponse.json({ user: publicUser(user) });
}
