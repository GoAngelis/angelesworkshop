"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useAuth } from "./AuthContext";
import { MAX_QTY, type CartLine, type CartQuote } from "@/lib/cart-types";

const STORAGE_KEY = "aw_cart_v2";

interface CartContextType {
  lines: CartLine[];
  count: number;
  isLoaded: boolean;
  /** Τιμολόγηση από τον server (μόνο για συνδεδεμένους πελάτες) */
  quote: CartQuote | null;
  quoteLoading: boolean;
  removedNotice: boolean;
  addToCart: (line: CartLine) => void;
  setQuantity: (productId: string, variantKey: string | null, quantity: number) => void;
  removeFromCart: (productId: string, variantKey: string | null) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const same = (a: { productId: string; variantKey: string | null }, productId: string, variantKey: string | null) =>
  a.productId === productId && (a.variantKey ?? null) === (variantKey ?? null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const locale = useLocale();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  // Η τιμολόγηση κρατιέται μαζί με το «κλειδί» του καλαθιού για το οποίο έγινε,
  // ώστε να ξέρουμε πότε είναι παλιά χωρίς επιπλέον state
  const [priced, setPriced] = useState<{ key: string; quote: CartQuote } | null>(null);
  const [removedNotice, setRemovedNotice] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);
  const requestId = useRef(0);

  // Φόρτωση από localStorage (μόνο στον browser, μετά το πρώτο render)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- συγχρονισμός με localStorage
      if (Array.isArray(saved)) setLines(saved.filter((l) => typeof l?.productId === "string"));
      localStorage.removeItem("cart"); // το καλάθι του παλιού site δεν είναι συμβατό
    } catch {
      /* αγνοούμε χαλασμένα δεδομένα */
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* π.χ. private mode */
    }
  }, [lines, isLoaded]);

  // Τιμολόγηση από τον server κάθε φορά που αλλάζει το καλάθι
  const linesKey = useMemo(
    () => `${locale}|${lines.map((l) => `${l.productId}:${l.variantKey ?? ""}:${l.quantity}`).join(",")}`,
    [lines, locale],
  );
  const needsQuote = isLoaded && !!user && lines.length > 0;

  useEffect(() => {
    if (!needsQuote) return;
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/cart/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines, locale }),
        });
        if (!res.ok || id !== requestId.current) return;
        const data: CartQuote = await res.json();
        if (data.removed.length) {
          setRemovedNotice(true);
          setLines((prev) => prev.filter((l) => !data.removed.some((r) => same(r, l.productId, l.variantKey))));
        } else {
          setPriced({ key: linesKey, quote: data });
        }
      } catch {
        /* δίκτυο: κρατάμε την προηγούμενη τιμολόγηση */
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [needsQuote, lines, locale, linesKey]);

  const quote = needsQuote && priced ? priced.quote : null;
  const quoteLoading = needsQuote && priced?.key !== linesKey;

  const addToCart = useCallback((line: CartLine) => {
    setRemovedNotice(false);
    setLines((prev) => {
      const existing = prev.find((l) => same(l, line.productId, line.variantKey));
      if (existing) {
        return prev.map((l) =>
          same(l, line.productId, line.variantKey) ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + line.quantity) } : l,
        );
      }
      return [...prev, { ...line, quantity: Math.min(MAX_QTY, Math.max(1, line.quantity)) }];
    });
    setCartOpen(true);
  }, []);

  const setQuantity = useCallback((productId: string, variantKey: string | null, quantity: number) => {
    setLines((prev) =>
      prev.map((l) => (same(l, productId, variantKey) ? { ...l, quantity: Math.min(MAX_QTY, Math.max(1, quantity)) } : l)),
    );
  }, []);

  const removeFromCart = useCallback((productId: string, variantKey: string | null) => {
    setLines((prev) => prev.filter((l) => !same(l, productId, variantKey)));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const count = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines]);

  return (
    <CartContext.Provider
      value={{
        lines,
        count,
        isLoaded,
        quote,
        quoteLoading,
        removedNotice,
        addToCart,
        setQuantity,
        removeFromCart,
        clearCart,
        isCartOpen,
        setCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
