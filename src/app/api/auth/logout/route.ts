import { NextResponse } from "next/server";
import { destroySession, originOk } from "@/lib/auth";
import { err } from "@/lib/api";
export async function POST(req: Request) {
  if (!originOk(req)) return err(403, "Bad origin");
  await destroySession();
  return NextResponse.json({ ok: true });
}
