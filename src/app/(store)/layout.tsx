import { StoreProvider } from "@/components/store-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getCurrencyContext } from "@/lib/store-data";
import { getContent, getSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [{ currencies, currencyCode }, content, settings, user, categories] = await Promise.all([
    getCurrencyContext(),
    getContent(),
    getSettings(),
    getCurrentUser(),
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
  ]);
  return (
    <StoreProvider currencies={currencies} initialCurrency={currencyCode}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:bg-bone focus:px-3 focus:py-2 focus:text-void">
        Skip to content
      </a>
      <Header
        promo={content.promoBar.enabled ? content.promoBar : null}
        categories={categories}
        isAdmin={user?.role === "ADMIN" || user?.role === "STAFF"}
      />
      <main id="main" className="min-h-[60vh]">
        {children}
      </main>
      <Footer settings={settings} categories={categories} />
    </StoreProvider>
  );
}
