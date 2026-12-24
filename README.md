# Ecommerce Modern — Multi-vendor Marketplace

Modern rebuild of the multi-vendor platform. The older platform in
`~/workspace/ecommerce-platform/` is untouched.

## Stack (what actually runs here)

- **Next.js 15 (App Router) + React 19 + TypeScript**
- **Tailwind CSS v4 + shadcn/ui** components (source copied into
  `src/components/ui/`: button, card, input, label, textarea, badge, sheet
  (cart drawer), dialog, dropdown-menu, tabs, table, skeleton, avatar,
  separator, select) + **Sonner** toasts
- **Framer Motion** animations (page/hero entrance, product-card hover,
  cart drawer item transitions, add-to-cart feedback)
- **TanStack Query** for client data fetching/caching
- **Zod** validation on every API input
- **Prisma 7 ORM on PostgreSQL** via `@prisma/adapter-pg`. On this VM a real
  PostgreSQL 19 cluster runs locally (embedded binaries, data in `.pg/data`,
  port **5433**, database/user `shop`). Production: point `DATABASE_URL` at
  any managed PostgreSQL — no code change.
- Redis is **not** running; rate limiting is in-memory. Redis remains the
  production option for shared cache/rate limits across instances.
- Auth: bcrypt password hashing, httpOnly session cookies (hashed tokens in
  DB), SameSite=Lax + Origin check on mutations (CSRF), in-memory rate
  limiting on login/register, security headers via `next.config.ts`.
- Money is integer **paise** everywhere; GST fields on products/orders;
  coupons; atomic stock reservation at checkout.

## Run it

```bash
npm install
npm run start:all     # starts PostgreSQL (5433) if needed + app on 3300
# first time only, after Postgres is up:
npx prisma generate && npx prisma db push && npm run seed
```

Restart after a reboot/session death: `npm run start:all` again (Postgres
data persists in `.pg/data`). To run only Postgres in the foreground:
`npm run pg`. App alone: `npm start` (port 3300).

Note on this VM's network: Prisma's engine download can be reset by the
proxy. If `prisma generate`/`db push` fails with ECONNRESET, fetch the
schema engine with curl and set `PRISMA_SCHEMA_ENGINE_BINARY` to it (the
cached copy under `~/.cache/prisma/.../schema-engine` works).

## Features

Storefront (live search with 300ms debounce + suggestions, category/brand/
price/sort/in-stock filters, banners, FAQs, wishlist, cart drawer, guest +
logged-in COD checkout, address auto-save, order tracking, invoice download,
verified-purchaser reviews with admin moderation — a review is `pending`
on submit/edit and appears publicly only after super-admin approval in
the admin Reviews tab; ratings/counts use approved reviews only),
account (orders, addresses, returns, support
tickets, notifications, profile & security: change password, sessions/devices
with revoke, delete account), seller (apply/approval, products, inventory,
orders/fulfilment, manual shipments, earnings ledger + settlements),
super-admin (dashboard, product/seller approval, orders, customers,
catalogue, coupons, warehouses, returns, support, banners/FAQs, finance
ledger + settlements, audit log, settings). Finance: append-only ledger
(sale/commission/seller-payable/tax/shipping/refund/payout) written at
checkout; commission from seller rate or Settings `commissionBps`.


## Demo accounts (seed only — delete/change before real use)

| Role | Email | Password |
|---|---|---|
| Super-admin | admin@demo.local | TestAdmin-2026! |
| Customer | customer@demo.local | DemoCustomer-2026! |
| Seller (Demo Store, approved) | seller@demo.local | DemoSeller-2026! |

Seed also creates 6 demo products with stock, categories, a warehouse and
coupon `DEMO10` (10% off above ₹499, max ₹200).

## Features

- Storefront: hero home, categories, search, product grid/detail, cart
  drawer + cart page, wishlist, guest + logged-in checkout, **address
  auto-save** (typed checkout address is saved and selectable/default next
  time), order tracking with shipment events.
- Seller: apply → super-admin approval, products CRUD (approval-gated;
  editing an approved product re-enters approval), inventory per warehouse,
  orders, fulfilment status, manual shipments (carrier/AWB).
- Super-admin: dashboard stats, product/seller approval, orders, customers,
  categories/brands, coupons, warehouses, mark COD collected.
- Mobile-responsive: tables scroll inside their container; no horizontal
  page overflow at 390px.

## Production notes

PostgreSQL **is running** for this instance (embedded cluster, port 5433).
For production, set `DATABASE_URL` to a managed PostgreSQL (Neon/Supabase/
VPS), run `npx prisma db push` (or migrations), seed/create-admin, set
`COOKIE_SECURE=1` behind HTTPS, and deploy Node 20+ (VPS or Vercel).
Redis (optional, multi-instance): replace the in-memory Map in
`src/lib/ratelimit.ts` with a Redis-backed limiter; add caching as needed.
Redis is not running here and is not claimed to be.


## Awaiting credentials (labelled in UI, never faked)

- **Razorpay** online payment — checkout shows it disabled/awaiting;
  selecting it via API returns 503. COD works fully.
- **Shiprocket** auto-booking/labels — manual carrier/AWB entry works now.
- **SMTP/SMS/WhatsApp, Google OAuth, phone OTP** — not configured; login
  page says so.

## Notes

- Prisma engine binaries download from binaries.prisma.sh; on this VM that
  download was reset by the network, so the schema engine was fetched with
  curl and `PRISMA_SCHEMA_ENGINE_BINARY` pointed at it for
  `prisma generate`/`db push`. On a normal network plain
  `npx prisma generate` works.

## Images

- **Demo products** ship with real photos (Unsplash originals) in
  `public/demo/` as WebP (≤1200px, ~13–108 KB each). The database stores
  only the path (`product.imageUrl` = `/demo/…webp`); the file lives in
  storage — never a binary blob in the DB. On a fresh clone/Codespace
  where `public/demo/` is missing, `npm run seed` re-downloads the
  originals and converts them to WebP automatically (offline: it warns
  and continues). Nothing is hotlinked at runtime.
- **Rendering** uses `next/image` everywhere (cards, product page, cart,
  search suggestions) with `sizes`, lazy loading below the fold, priority
  only for the first card row / product hero, blur placeholders for demo
  photos, and fixed aspect-ratio boxes (no layout shift). Next serves
  sized AVIF/WebP variants (`images.formats` in `next.config.ts`).
- **Seller uploads**: `POST /api/seller/upload` (approved seller or admin,
  multipart `file`, optional `productId`). JPEG/PNG/WebP up to 5 MB;
  processed with sharp (auto-rotate, resize ≤1600px, metadata stripped,
  converted to WebP) and stored under `UPLOAD_DIR` (env, default
  `./uploads`) with a content-hash filename, served at
  `/api/uploads/<hash>.webp` with `Cache-Control: immutable`. The returned
  URL is saved in `product.imageUrl`.
- **Production storage**: point `UPLOAD_DIR` at a persistent volume, or
  swap the two functions in `src/lib/storage.ts` for an S3-compatible
  bucket (AWS S3 / Cloudflare R2) + CDN — same signatures, return the
  public URL. No other code changes needed.
