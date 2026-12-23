import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export async function GET() {
  const [categories, brands] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    db.brand.findMany({ orderBy: { name: "asc" } }),
  ]);
  return NextResponse.json({ categories, brands });
}
