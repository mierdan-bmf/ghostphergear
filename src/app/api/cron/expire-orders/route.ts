import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { expireStaleOrders } from "@/lib/orders";

// Call on a schedule (e.g. Vercel Cron) with header `Authorization: Bearer <CRON_SECRET>`.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const ok = Boolean(secret) && given.length === secret!.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret!));
  if (!ok) return new NextResponse("Not found", { status: 404 });
  const expired = await expireStaleOrders();
  return NextResponse.json({ expired });
}
