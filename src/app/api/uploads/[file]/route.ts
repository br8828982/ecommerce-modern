import { readImage } from "@/lib/storage";

/**
 * Serves uploaded product images from UPLOAD_DIR. Filenames are content
 * hashes (immutable), so browsers/CDNs can cache them forever.
 * next/image fetches these server-side to produce sized AVIF/WebP variants.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const data = await readImage(file);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
