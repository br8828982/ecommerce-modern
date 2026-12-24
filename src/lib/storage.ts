import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";

/**
 * Image storage — single swappable module.
 *
 * Today: local disk under UPLOAD_DIR (default ./uploads), served by
 * src/app/api/uploads/[file]/route.ts with immutable cache headers
 * (filenames are content hashes, so they never change).
 *
 * Production: swap the two functions below for an S3-compatible bucket
 * (AWS S3 / Cloudflare R2 / Backblaze B2) — keep the same signatures and
 * return the public CDN URL from saveImage(). Nothing else in the app
 * needs to change; product.imageUrl just stores the returned URL.
 */
const uploadDir = () => path.resolve(process.env.UPLOAD_DIR ?? "./uploads");

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type SavedImage = { url: string; width: number; height: number; bytes: number };

/** Validate + process (auto-rotate, resize ≤1600px, strip metadata, WebP) + store. */
export async function saveImage(input: Buffer, contentType: string): Promise<SavedImage> {
  if (!ACCEPTED_TYPES.includes(contentType as (typeof ACCEPTED_TYPES)[number]))
    throw new Error("Only JPEG, PNG or WebP images are allowed");
  if (input.byteLength === 0 || input.byteLength > MAX_UPLOAD_BYTES)
    throw new Error("Image must be between 1 byte and 5 MB");

  let processed: Buffer;
  let info: OutputInfo;
  try {
    // sharp re-encodes from pixels: EXIF/GPS metadata is dropped, and a
    // non-image payload fails here even if the MIME type lied.
    const result = await sharp(input, { failOn: "error" })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    processed = result.data;
    info = result.info;
  } catch {
    throw new Error("That file is not a valid image");
  }

  const hash = createHash("sha256").update(processed).digest("hex").slice(0, 24);
  const filename = `${hash}.webp`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), filename), processed);
  return { url: `/api/uploads/${filename}`, width: info.width, height: info.height, bytes: processed.byteLength };
}

const SAFE_FILENAME = /^[a-f0-9]{24}\.webp$/;

/** Read a stored image by filename. Returns null for anything unexpected. */
export async function readImage(filename: string): Promise<Buffer | null> {
  if (!SAFE_FILENAME.test(filename)) return null;
  try {
    return await readFile(path.join(uploadDir(), filename));
  } catch {
    return null;
  }
}
