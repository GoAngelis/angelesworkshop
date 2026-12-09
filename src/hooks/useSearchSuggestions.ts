"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import type { CardProduct } from "@/lib/catalog";

// Προτάσεις αναζήτησης από τον server (με καθυστέρηση 300ms ανάμεσα στα πλήκτρα)
export function useSearchSuggestions(query: string) {
  const locale = useLocale();
  const q = query.trim();
  const key = `${locale}::${q}`;
  const [state, setState] = useState<{ key: string; results: CardProduct[] }>({ key: "", results: [] });

  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&locale=${locale}`, { signal: ctrl.signal });
        setState({ key, results: res.ok ? await res.json() : [] });
      } catch {
        /* ακυρώθηκε ή πρόβλημα δικτύου */
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, locale, key]);

  const active = q.length >= 2;
  return {
    results: active && state.key === key ? state.results : [],
    loading: active && state.key !== key,
  };
}
