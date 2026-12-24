// DEMO seed — explicit, labelled demo data for testing only.
// Run: npm run seed   (safe to re-run; skips existing demo accounts)
import { PrismaClient } from "../src/generated/prisma/client.ts";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Demo images: the DB stores only the path (/demo/…webp in imageUrl), the
// file itself lives in public/demo/ — the standard pattern (DB = link,
// storage = file; production uploads go to UPLOAD_DIR / S3, see README).
// WebP binaries don't travel with a git clone of this repo, so on a fresh
// clone/Codespace the seed re-downloads the Unsplash originals and converts
// them to WebP. Existing files are left untouched; offline = warn + continue.
const DEMO_IMAGES = [
  ["demo-wireless-headphones.webp", "photo-1505740420928-5e560c06d30e", 80],
  ["demo-smart-watch.webp", "photo-1546868871-7041f2a55e12", 80],
  ["demo-bluetooth-speaker.webp", "photo-1545454675-3531b543be5d", 80],
  ["demo-cotton-t-shirt.webp", "photo-1521572163474-6864f9cf17ab", 80],
  ["demo-steel-bottle-1l.webp", "photo-1602143407151-7111542de6e8", 80],
  ["demo-basmati-rice-5kg.webp", "photo-1586201375761-83865001e31c", 70],
];
async function ensureDemoImages() {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "demo");
  await mkdir(dir, { recursive: true });
  for (const [file, photoId, quality] of DEMO_IMAGES) {
    const dest = path.join(dir, file);
    try { await access(dest); continue; } catch { /* missing — fetch below */ }
    try {
      const res = await fetch(`https://images.unsplash.com/${photoId}?w=1200&q=80&auto=format&fit=crop`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await sharp(buf).resize({ width: 1200, withoutEnlargement: true }).webp({ quality }).toFile(dest);
      console.log(`Demo image downloaded: public/demo/${file}`);
    } catch (e) {
      console.warn(`⚠ Could not download demo image ${file} (${e.message}). Seeding continues; the product will show a placeholder until the file exists in public/demo/.`);
    }
  }
}
await ensureDemoImages();
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://shop:shop_local_pw@127.0.0.1:5433/shop" }) });
const hash = (p) => bcrypt.hash(p, 12);
async function user(email, name, password, role) {
  return db.user.upsert({ where: { email }, update: {}, create: { email, name, role, passwordHash: await hash(password) } });
}
const admin = await user("admin@demo.local", "Demo Admin", "TestAdmin-2026!", "admin");
const customer = await user("customer@demo.local", "Demo Customer", "DemoCustomer-2026!", "customer");
const sellerUser = await user("seller@demo.local", "Demo Seller", "DemoSeller-2026!", "seller");
const seller = await db.seller.upsert({ where: { userId: sellerUser.id }, update: { status: "approved", kycStatus: "verified" },
  create: { userId: sellerUser.id, businessName: "Demo Store", status: "approved", kycStatus: "verified", storeDescription: "Demo seller store" } });
const warehouse = await db.warehouse.upsert({ where: { code: "WH-KOL-01" }, update: {},
  create: { code: "WH-KOL-01", name: "Main Warehouse", city: "Kolkata", state: "West Bengal", pincode: "700001" } });
const cats = {};
for (const name of ["Electronics", "Fashion", "Home & Kitchen", "Grocery"]) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  cats[name] = await db.category.upsert({ where: { slug }, update: {}, create: { name, slug } });
}
const brand = await db.brand.upsert({ where: { slug: "demo-brand" }, update: {}, create: { name: "Demo Brand", slug: "demo-brand" } });
// Demo photos: Unsplash originals bundled in public/demo/ as WebP (≤1200px),
// served through next/image. Paths are stored in product.imageUrl.
const demoProducts = [
  ["Demo Wireless Headphones", "Electronics", 149900, 299900, "DEMO-HP-001", "Bluetooth over-ear headphones with 40h battery (demo product).", "/demo/demo-wireless-headphones.webp"],
  ["Demo Smart Watch", "Electronics", 249900, 499900, "DEMO-SW-001", "AMOLED display, SpO2 and heart-rate tracking (demo product).", "/demo/demo-smart-watch.webp"],
  ["Demo Cotton T-Shirt", "Fashion", 59900, 129900, "DEMO-TS-001", "Premium cotton tee (demo product).", "/demo/demo-cotton-t-shirt.webp"],
  ["Demo Steel Bottle 1L", "Home & Kitchen", 44900, 89900, "DEMO-SB-001", "Vacuum-insulated steel bottle (demo product).", "/demo/demo-steel-bottle-1l.webp"],
  ["Demo Basmati Rice 5kg", "Grocery", 64900, 79900, "DEMO-BR-001", "Long-grain basmati rice (demo product).", "/demo/demo-basmati-rice-5kg.webp"],
  ["Demo Bluetooth Speaker", "Electronics", 179900, 349900, "DEMO-BS-001", "Portable speaker, deep bass (demo product).", "/demo/demo-bluetooth-speaker.webp"],
];
for (const [name, cat, price, mrp, sku, description, imageUrl] of demoProducts) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const product = await db.product.upsert({ where: { slug }, update: { status: "active", imageUrl },
    create: { sellerId: seller.id, categoryId: cats[cat].id, brandId: brand.id, name, slug, description,
      pricePaise: price, mrpPaise: mrp, gstBps: 1800, status: "active", featured: true, imageUrl } });
  const variant = await db.variant.upsert({ where: { sku }, update: {}, create: { productId: product.id, sku, name: "Default" } });
  await db.inventory.upsert({ where: { variantId_warehouseId: { variantId: variant.id, warehouseId: warehouse.id } },
    update: { onHand: 50 }, create: { variantId: variant.id, warehouseId: warehouse.id, onHand: 50 } });
}
await db.coupon.upsert({ where: { code: "DEMO10" }, update: {},
  create: { code: "DEMO10", percentOff: 10, maxOffPaise: 20000, minOrderPaise: 49900 } });
for (const [key, value] of [["storeName","My Store"],["commissionBps","1000"],["shippingPaise","4900"],["freeShipAbovePaise","49900"]])
  await db.setting.upsert({ where: { key }, update: {}, create: { key, value } });
// Demo banners (admin can edit/delete in Banners & FAQs). Backfills image
// on already-seeded rows so re-seeding restores the carousel. No category =
// general "For You" carousel; category banners show on that tab only
// (Flipkart-style per-category carousel).
for (const b of [
  { title: "Festive Sale — up to 50% off", subtitle: "Electronics, fashion and more from many sellers (demo banner)", imageUrl: "/demo/demo-wireless-headphones.webp", linkUrl: "/products", sortOrder: 1 },
  { title: "Cash on Delivery available", subtitle: "Pay at your door, no card needed (demo banner)", imageUrl: "/demo/demo-smart-watch.webp", linkUrl: "/products", sortOrder: 2 },
  { title: "New season styles", subtitle: "Fresh fashion from many sellers (demo banner)", imageUrl: "/demo/demo-cotton-t-shirt.webp", linkUrl: "/products", sortOrder: 3 },
  { title: "Electronics Fest — headphones & more", subtitle: "Up to 50% off audio (demo banner)", imageUrl: "/demo/demo-bluetooth-speaker.webp", linkUrl: "/products?category=electronics", sortOrder: 1, category: "Electronics" },
  { title: "Smart wearables from ₹2,499", subtitle: "AMOLED watches, COD available (demo banner)", imageUrl: "/demo/demo-smart-watch.webp", linkUrl: "/products?category=electronics", sortOrder: 2, category: "Electronics" },
  { title: "Fashion Sale — tees from ₹599", subtitle: "Premium cotton, new season (demo banner)", imageUrl: "/demo/demo-cotton-t-shirt.webp", linkUrl: "/products?category=fashion", sortOrder: 1, category: "Fashion" },
  { title: "Wardrobe refresh", subtitle: "Fresh styles from many sellers (demo banner)", imageUrl: "/demo/demo-cotton-t-shirt.webp", linkUrl: "/products?category=fashion", sortOrder: 2, category: "Fashion" },
  { title: "Grocery staples, doorstep delivery", subtitle: "Basmati & daily essentials (demo banner)", imageUrl: "/demo/demo-basmati-rice-5kg.webp", linkUrl: "/products?category=grocery", sortOrder: 1, category: "Grocery" },
  { title: "Kitchen upgrades from ₹449", subtitle: "Steel bottles & home essentials (demo banner)", imageUrl: "/demo/demo-steel-bottle-1l.webp", linkUrl: "/products?category=home-kitchen", sortOrder: 1, category: "Home & Kitchen" },
  { title: "Home essentials sale", subtitle: "Everyday upgrades, COD available (demo banner)", imageUrl: "/demo/demo-steel-bottle-1l.webp", linkUrl: "/products?category=home-kitchen", sortOrder: 2, category: "Home & Kitchen" },
]) {
  const { category, ...data } = b;
  data.categoryId = category ? cats[category].id : null;
  const existing = await db.banner.findFirst({ where: { title: b.title } });
  if (existing) await db.banner.update({ where: { id: existing.id }, data: { imageUrl: data.imageUrl, subtitle: data.subtitle, sortOrder: data.sortOrder, categoryId: data.categoryId } });
  else await db.banner.create({ data });
}
if (!(await db.faq.count())) await db.faq.createMany({ data: [
  { question: "How do I pay?", answer: "Cash on Delivery works now. Online payment (Razorpay) is awaiting credentials and will be enabled once configured.", sortOrder: 1 },
  { question: "How do returns work?", answer: "Open your order in My Account and request a return for an item. Admin reviews it and refund status is shown on the return.", sortOrder: 2 },
  { question: "How do I sell here?", answer: "Create an account, go to Sell, apply with your store name. After super-admin approval you can add products.", sortOrder: 3 },
]});
console.log("Demo seed done. Accounts: admin@demo.local / TestAdmin-2026! · customer@demo.local / DemoCustomer-2026! · seller@demo.local / DemoSeller-2026!");
await db.$disconnect();
