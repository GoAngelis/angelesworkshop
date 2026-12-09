"use client";

import { useEffect } from "react";

// Απενεργοποίηση δεξιού κλικ (προστασία εικόνων), όπως στο παλιό site
export default function DisableRightClick() {
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      // Στα πεδία φόρμας αφήνουμε το δεξί κλικ (επικόλληση κλπ.)
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select")) return;
      e.preventDefault();
    };
    document.addEventListener("contextmenu", handler);
    return () => document.removeEventListener("contextmenu", handler);
  }, []);
  return null;
}
