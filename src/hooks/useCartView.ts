"use client";

import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

// Ό,τι χρειάζονται τα δύο συρτάρια καλαθιού (desktop και κινητό):
// οι γραμμές με τις τιμές του server όπου υπάρχουν.
export function useCartView() {
  const cart = useCart();
  const { user } = useAuth();
  const quote = cart.quote;

  const items = cart.lines.map((l) => {
    const priced = quote?.lines.find((p) => p.productId === l.productId && p.variantKey === l.variantKey);
    return {
      key: `${l.productId}::${l.variantKey ?? ""}`,
      productId: l.productId,
      variantKey: l.variantKey,
      quantity: l.quantity,
      title: priced?.title ?? l.title,
      variantTitle: priced?.variantTitle ?? l.variantTitle ?? null,
      imageUrl: priced?.imageUrl ?? l.imageUrl ?? null,
      lineTotal: user && priced && priced.quantity === l.quantity ? priced.lineTotal : null,
    };
  });

  const subtotal = user ? (quote?.subtotal ?? null) : null;
  const minOrder = quote?.minOrderAmount ?? null;
  const canCheckout = !!user && !!quote && quote.meetsMinimum && !cart.quoteLoading;

  return { ...cart, user, items, subtotal, minOrder, canCheckout };
}
