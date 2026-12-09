import { defineRouting } from "next-intl/routing";

// Ελληνικά στη διεύθυνση χωρίς πρόθεμα (/product/...), αγγλικά με /en (/en/product/...).
// Οι επισκέπτες από το εξωτερικό μεταφέρονται αυτόματα στα αγγλικά με βάση τον browser τους.
export const routing = defineRouting({
  locales: ["el", "en"],
  defaultLocale: "el",
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];
