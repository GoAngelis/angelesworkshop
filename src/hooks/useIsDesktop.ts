"use client";

import { useSyncExternalStore } from "react";

// true σε οθόνες πάνω από 1024px (ίδιο όριο με το CSS του site)
const QUERY = "(min-width: 1025px)";

export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
}
