import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export async function GET() {
  const [banners, faqs] = await Promise.all([
    db.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    db.faq.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return NextResponse.json({ banners, faqs });
}
