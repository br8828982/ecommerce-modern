// Create/promote a super-admin. No default credentials ship with the app.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='strong-pass-10+' npm run create-admin
import { PrismaClient } from "../src/generated/prisma/client.ts";
import bcrypt from "bcryptjs";
const email = (process.env.ADMIN_EMAIL || process.argv[2] || "").toLowerCase();
const password = process.env.ADMIN_PASSWORD || process.argv[3] || "";
if (!email.includes("@") || password.length < 10) {
  console.error("Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='<10+ chars>' npm run create-admin");
  process.exit(1);
}
import { PrismaPg } from "@prisma/adapter-pg";
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://shop:shop_local_pw@127.0.0.1:5433/shop" }) });
await db.user.upsert({ where: { email },
  update: { role: "admin", status: "active", passwordHash: await bcrypt.hash(password, 12) },
  create: { email, name: "Admin", role: "admin", passwordHash: await bcrypt.hash(password, 12) } });
console.log(`Admin ready: ${email}`);
await db.$disconnect();
