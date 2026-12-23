import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, createSession, publicUser, originOk } from "@/lib/auth";
import { err, body } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
const schema = z.object({ name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(8).max(100) });
export async function POST(req: Request) {
  if (!originOk(req)) return err(403, "Bad origin");
  if (!rateLimit("register:" + (req.headers.get("x-forwarded-for") ?? "local"), 10, 3600e3)) return err(429, "Too many attempts");
  const parsed = schema.safeParse(await body(req));
  if (!parsed.success) return err(400, parsed.error.issues[0].message);
  const email = parsed.data.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) return err(409, "Email already registered");
  const user = await db.user.create({ data: { name: parsed.data.name, email, passwordHash: await hashPassword(parsed.data.password) } });
  await createSession(user.id, req);
  return NextResponse.json({ user: publicUser(user) }, { status: 201 });
}
