import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { hashToken, newToken } from "./tokens";
import bcrypt from "bcryptjs";
import { db } from "./db";

export const SESSION_COOKIE = "gpg_session";
const SESSION_DAYS = 30;

export type Role = "CUSTOMER" | "STAFF" | "ADMIN";

// What each staff role may do in the admin. ADMIN can do everything.
const STAFF_SECTIONS = new Set(["overview", "orders", "products", "inventory", "customers", "messages", "reviews"]);

export { hashToken, newToken };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.session.create({ data: { id: hashToken(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async () => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { id: hashToken(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date()) return null;
  const { passwordHash: _omit, ...user } = session.user;
  return user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export function canAccess(role: string, section: string) {
  if (role === "ADMIN") return true;
  if (role === "STAFF") return STAFF_SECTIONS.has(section);
  return false;
}

/** Use at the top of every admin page AND every admin server action. */
export async function requireAdmin(section = "overview") {
  const user = await getCurrentUser();
  if (!user) redirect(`/account/login?next=/admin`);
  if (!canAccess(user.role, section)) redirect(user.role === "CUSTOMER" ? "/" : "/admin?denied=1");
  return user;
}

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
}
