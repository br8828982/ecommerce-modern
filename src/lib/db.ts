import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
// PostgreSQL via driver adapter. Local VM: embedded cluster on port 5433
// (scripts/pg.mjs). Production: managed PostgreSQL via DATABASE_URL.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://shop:shop_local_pw@127.0.0.1:5433/shop" });
const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") g.prisma = db;
