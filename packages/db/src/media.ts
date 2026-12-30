// Photos live in <data>/uploads and are served by the storefront at /media/<file>.
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dataDir, UserError } from "./db.ts";

const TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
};

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function uploadsDir(): string {
  return path.join(dataDir(), "uploads");
}

/** Saves one photo and returns its public path, e.g. "/media/k3j9x2.webp". */
export function saveUpload(bytes: Uint8Array, mimeType: string): string {
  const ext = TYPES[mimeType];
  if (!ext || ext === ".svg") throw new UserError("الصورة لازم تكون JPG أو PNG أو WEBP أو AVIF");
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new UserError("أقصى حجم للصورة 5 ميجا");
  return writeMedia(`${randomBytes(9).toString("base64url")}${ext}`, bytes);
}

/** Writes a file under uploads with a known name (the seed uses this for its artwork). */
export function writeMedia(fileName: string, content: Uint8Array | string): string {
  mkdirSync(uploadsDir(), { recursive: true });
  writeFileSync(path.join(uploadsDir(), fileName), content);
  return `/media/${fileName}`;
}

/** Reads a stored file by its name, refusing anything that is not a plain file name in uploads. */
export function readMedia(fileName: string): { bytes: Buffer; type: string } | null {
  if (!/^[\w-]+\.(jpg|png|webp|avif|svg)$/.test(fileName)) return null;
  const ext = path.extname(fileName);
  const type = Object.entries(TYPES).find(([, e]) => e === ext)?.[0];
  try {
    return { bytes: readFileSync(path.join(uploadsDir(), fileName)), type: type! };
  } catch {
    return null;
  }
}
