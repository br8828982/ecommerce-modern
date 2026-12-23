import { NextResponse } from "next/server";
import { currentUser, originOk } from "./auth";
export const err = (status: number, message: string) => NextResponse.json({ error: { message } }, { status });
type User = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
export type GuardResult = { res: NextResponse; user?: undefined } | { res?: undefined; user: User };
export async function guard(req: Request, roles?: string[]): Promise<GuardResult> {
  if (req.method !== "GET" && !originOk(req)) return { res: err(403, "Bad origin") };
  const user = await currentUser();
  if (!user) return { res: err(401, "Login required") };
  if (roles && !roles.includes(user.role)) return { res: err(403, "Not allowed") };
  return { user };
}
export async function body(req: Request) { try { return await req.json(); } catch { return {}; } }
