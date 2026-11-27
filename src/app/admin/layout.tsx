import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { requireAdmin, canAccess } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/admin-nav";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Admin", template: "%s — Admin" }, robots: { index: false, follow: false } };

const SECTIONS = [
  { href: "/admin", label: "Overview", section: "overview" },
  { href: "/admin/orders", label: "Orders", section: "orders" },
  { href: "/admin/products", label: "Products", section: "products" },
  { href: "/admin/categories", label: "Categories", section: "products" },
  { href: "/admin/inventory", label: "Inventory", section: "inventory" },
  { href: "/admin/customers", label: "Team accounts", section: "customers" },
  { href: "/admin/discounts", label: "Discounts", section: "discounts" },
  { href: "/admin/shipping", label: "Shipping and tax", section: "shipping" },
  { href: "/admin/currencies", label: "Currencies", section: "settings" },
  { href: "/admin/reports", label: "Reports", section: "reports" },
  { href: "/admin/content", label: "Homepage and content", section: "content" },
  { href: "/admin/policies", label: "Policies", section: "content" },
  { href: "/admin/messages", label: "Messages", section: "messages" },
  { href: "/admin/newsletter", label: "Newsletter", section: "marketing" },
  { href: "/admin/settings", label: "Settings", section: "settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("overview");
  const [newMessages, pendingOrders] = await Promise.all([
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.order.count({ where: { status: { in: ["PENDING_PAYMENT", "PAID", "PROCESSING"] } } }),
  ]);
  const badges: Record<string, number> = { "/admin/messages": newMessages, "/admin/orders": pendingOrders };
  const items = SECTIONS.filter((s) => canAccess(user.role, s.section)).map((s) => ({ ...s, badge: badges[s.href] ?? 0 }));
  return (
    <div className="min-h-[100svh] md:grid md:grid-cols-[240px_1fr]">
      <aside className="border-b border-steel bg-iron md:sticky md:top-0 md:h-[100svh] md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <Link href="/admin" className="flex items-center gap-3">
            <Image src="/images/logo-bone.png" alt="Ghostphergear" width={761} height={427} className="h-9 w-auto" />
            <span className="eyebrow">Admin</span>
          </Link>
        </div>
        <AdminNav items={items} />
        <div className="hidden border-t border-steel px-5 py-4 text-xs text-ash md:block">
          <p className="truncate">{user.email}</p>
          <p className="font-mono uppercase">{user.role}</p>
          <div className="mt-3 flex gap-4">
            <Link href="/" className="link">
              View store
            </Link>
            <form action={logout}>
              <button className="link">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
