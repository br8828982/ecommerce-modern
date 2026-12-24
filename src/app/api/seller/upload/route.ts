import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guard, err } from "@/lib/api";
import { MAX_UPLOAD_BYTES, saveImage } from "@/lib/storage";

/**
 * Product image upload (multipart form: `file`, optional `productId`).
 * Approved sellers and admins only. The image is validated, processed to
 * WebP (≤1600px, metadata stripped) and stored via src/lib/storage.ts;
 * when productId is given, that product's imageUrl is updated in the DB.
 */
export async function POST(req: Request) {
  const g = await guard(req);
  if (g.res) return g.res;
  const isAdmin = g.user.role === "admin";
  if (!isAdmin && g.user.seller?.status !== "approved")
    return err(403, "Approved seller account required");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return err(400, "Expected multipart form data");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return err(400, "No image file provided");
  if (file.size > MAX_UPLOAD_BYTES) return err(413, "Image must be 5 MB or smaller");

  let saved;
  try {
    saved = await saveImage(Buffer.from(await file.arrayBuffer()), file.type);
  } catch (e) {
    return err(400, e instanceof Error ? e.message : "Upload failed");
  }

  const productId = form.get("productId");
  if (typeof productId === "string" && productId) {
    const product = await db.product.findFirst({
      where: isAdmin ? { id: productId } : { id: productId, sellerId: g.user.seller!.id },
    });
    if (!product) return err(404, "Product not found");
    await db.product.update({ where: { id: product.id }, data: { imageUrl: saved.url } });
  }

  return NextResponse.json({ imageUrl: saved.url, width: saved.width, height: saved.height, bytes: saved.bytes }, { status: 201 });
}
