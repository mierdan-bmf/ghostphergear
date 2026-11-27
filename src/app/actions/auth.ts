"use server";

// Sign-in is for the store owner and staff only (the admin). Customers don't have
// accounts: they check out as guests and send their order on WhatsApp.
// New admin accounts and password resets: `npm run admin:create` (see README).
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp, createSession, destroySession, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export type AuthState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

function safeNext(next: FormDataEntryValue | null) {
  const n = String(next || "");
  return n.startsWith("/") && !n.startsWith("//") ? n : null;
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const ip = await clientIp();
  const emailRaw = String(formData.get("email") || "").trim().toLowerCase();
  if (!rateLimit(`login:${ip}`, 10, 10 * 60_000) || !rateLimit(`login:${emailRaw}`, 8, 10 * 60_000))
    return { ok: false, message: "Too many sign-in attempts. Wait 10 minutes and try again." };
  const user = await db.user.findUnique({ where: { email: emailRaw } });
  // Same message whether the email exists or not, and only admin/staff may sign in.
  if (
    !user ||
    (user.role !== "ADMIN" && user.role !== "STAFF") ||
    !(await verifyPassword(String(formData.get("password") || ""), user.passwordHash))
  )
    return { ok: false, message: "Email or password is incorrect." };
  await createSession(user.id);
  const next = safeNext(formData.get("next"));
  redirect(next && next.startsWith("/admin") ? next : "/admin");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
