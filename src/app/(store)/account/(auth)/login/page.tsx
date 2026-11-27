import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

// Store owner / staff sign-in for the admin. Customers don't need an account.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user && (user.role === "ADMIN" || user.role === "STAFF")) redirect(next?.startsWith("/admin") ? next : "/admin");
  return (
    <>
      <h1 className="display text-7xl">Admin</h1>
      <p className="mb-10 mt-4 text-chrome">Sign in to manage products, stock and orders.</p>
      <LoginForm next={next} />
    </>
  );
}
