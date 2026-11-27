import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { put } from "@vercel/blob";

// Image uploads from the admin.
// - On Vercel (a Blob store is connected, so BLOB_READ_WRITE_TOKEN is set): saved to Vercel Blob.
// - Otherwise: saved to public/uploads (your own computer or a VPS).

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
// Vercel rejects request bodies over 4.5 MB, so keep uploads under that.
const MAX_BYTES = 4 * 1024 * 1024;

function sniff(buf: Buffer) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(4, 12).toString().startsWith("ftypavi")) return "image/avif";
  return null;
}

export async function saveImage(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error("Images must be 4 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !ALLOWED[type]) throw new Error("Upload a JPG, PNG, WebP or AVIF image.");
  const name = `${randomUUID()}.${ALLOWED[type]}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`products/${name}`, buf, { access: "public", contentType: type });
    return blob.url;
  }
  if (process.env.VERCEL) throw new Error("Image uploads need a Vercel Blob store connected to this project.");

  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${name}`;
}
