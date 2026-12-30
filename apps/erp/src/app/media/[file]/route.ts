import { readMedia } from "@ruby/db";

// Product and category photos from <data>/uploads (written by the ERP and the seed).
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const media = readMedia((await params).file);
  if (!media) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(media.bytes), {
    headers: {
      "Content-Type": media.type,
      // Names are random and never reused, so a photo never changes under its URL.
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
