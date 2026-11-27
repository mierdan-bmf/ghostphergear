"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { formatIn, formatMYR, type CurrencyInfo } from "@/lib/money";
import { track } from "./analytics";

export type CartItem = {
  variantId: string;
  quantity: number;
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  size: string;
  color: string;
  unitPriceSen: number;
};

type Toast = { id: number; message: string; tone: "ok" | "error" };

type StoreCtx = {
  currencies: CurrencyInfo[];
  currency: CurrencyInfo;
  setCurrency: (code: string) => void;
  format: (sen: number) => string;
  cart: CartItem[];
  cartReady: boolean;
  cartCount: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  swapVariant: (oldId: string, next: { variantId: string; size: string; color: string }) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toast: (message: string, tone?: "ok" | "error") => void;
};

const Ctx = createContext<StoreCtx | null>(null);
const CART_KEY = "gpg_cart_v1";
const MAX_QTY = 10;

export function StoreProvider({
  children,
  currencies,
  initialCurrency,
}: {
  children: React.ReactNode;
  currencies: CurrencyInfo[];
  initialCurrency: string;
}) {
  const fallback = currencies.find((c) => c.code === "MYR") ?? { code: "MYR", symbol: "RM", rate: 1, name: "Malaysian Ringgit" };
  const [code, setCode] = useState(initialCurrency);
  const currency = currencies.find((c) => c.code === code) ?? fallback;

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) setCart(JSON.parse(raw));
    } catch {}
    setCartReady(true);
    const sync = (e: StorageEvent) => {
      if (e.key === CART_KEY) setCart(e.newValue ? JSON.parse(e.newValue) : []);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (cartReady) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, cartReady]);

  const toast = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const setCurrency = useCallback((next: string) => {
    setCode(next);
    document.cookie = `gpg_currency=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, []);

  const value = useMemo<StoreCtx>(
    () => ({
      currencies,
      currency,
      setCurrency,
      format: (sen) => (currency.code === "MYR" ? formatMYR(sen) : `≈ ${formatIn(sen, currency)}`),
      cart,
      cartReady,
      cartCount: cart.reduce((s, i) => s + i.quantity, 0),
      addItem: (item, quantity) => {
        setCart((c) => {
          const existing = c.find((x) => x.variantId === item.variantId);
          if (existing)
            return c.map((x) => (x.variantId === item.variantId ? { ...x, ...item, quantity: Math.min(MAX_QTY, x.quantity + quantity) } : x));
          return [...c, { ...item, quantity: Math.min(MAX_QTY, quantity) }];
        });
        track("add_to_cart", { currency: "MYR", value: (item.unitPriceSen * quantity) / 100, items: [{ item_id: item.variantId, item_name: item.name, item_variant: item.size, quantity }] });
      },
      setQuantity: (variantId, quantity) =>
        setCart((c) =>
          quantity <= 0
            ? c.filter((x) => x.variantId !== variantId)
            : c.map((x) => (x.variantId === variantId ? { ...x, quantity: Math.min(MAX_QTY, quantity) } : x)),
        ),
      swapVariant: (oldId, next) =>
        setCart((c) => {
          const old = c.find((x) => x.variantId === oldId);
          if (!old) return c;
          const merged = c.find((x) => x.variantId === next.variantId);
          const rest = c.filter((x) => x.variantId !== oldId && x.variantId !== next.variantId);
          return [...rest, { ...old, ...next, quantity: Math.min(MAX_QTY, old.quantity + (merged?.quantity ?? 0)) }];
        }),
      removeItem: (variantId) => setCart((c) => c.filter((x) => x.variantId !== variantId)),
      clearCart: () => setCart([]),
      drawerOpen,
      setDrawerOpen,
      toast,
    }),
    [currencies, currency, setCurrency, cart, cartReady, drawerOpen, toast],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`animate-fade-up pointer-events-auto w-full max-w-sm border px-4 py-3 text-sm ${
              t.tone === "error" ? "border-oxblood bg-[#1a0d0e] text-bone" : "border-steel bg-iron text-bone"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/** Shows a MYR price in the visitor's chosen currency. Non-MYR amounts are estimates. */
export function Price({ sen, compareAt, className }: { sen: number; compareAt?: number | null; className?: string }) {
  const { format, currency } = useStore();
  const onSale = compareAt != null && compareAt > sen;
  return (
    <span className={className} title={currency.code !== "MYR" ? `Price in MYR: ${formatMYR(sen)}` : undefined}>
      <span className={onSale ? "text-oxblood-hi" : undefined}>{format(sen)}</span>
      {onSale && <span className="ml-2 text-ash line-through">{format(compareAt!)}</span>}
    </span>
  );
}
