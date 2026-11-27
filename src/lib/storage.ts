import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

// Image uploads. "local" writes to public/uploads — fine on a VPS or your own
// machine, but NOT on Vercel (read-only filesystem). For Vercel, implement the
// same function with Vercel Blob, Supabase Storage or S3 (see docs/DEPLOYMENT.md).

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const MAX_BYTES = 8 * 1024 * 1024;

function sniff(buf: Buffer) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(4, 12).toString().startsWith("ftypavi")) return "image/avif";
  return null;
}

export async function saveImage(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error("Images must be 8 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !ALLOWED[type]) throw new Error("Upload a JPG, PNG, WebP or AVIF image.");
  const driver = process.env.STORAGE_DRIVER || "local";
  if (driver !== "local") throw new Error(`Storage driver "${driver}" is not implemented yet.`);
  const name = `${randomUUID()}.${ALLOWED[type]}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${name}`;
}
