// Τι κρατάει το καλάθι στον browser: ΜΟΝΟ ποιο προϊόν, ποια παραλλαγή και πόσα.
// Τιμές και βάρη τα υπολογίζει πάντα ο server από το Sanity.
export interface CartLine {
  productId: string;
  /** Το _key της παραλλαγής στο Sanity, ή null για προϊόν χωρίς παραλλαγές */
  variantKey: string | null;
  quantity: number;
  /** Μόνο για εμφάνιση μέχρι να έρθει η απάντηση του server */
  title: string;
  variantTitle?: string | null;
  imageUrl?: string | null;
  slug?: string | null;
}

export interface PricedLine {
  productId: string;
  variantKey: string | null;
  quantity: number;
  title: string;
  variantTitle: string | null;
  sku: string | null;
  slug: string | null;
  imageUrl: string | null;
  unitPrice: number;
  lineTotal: number;
  weight: number;
}

export interface ShippingQuote {
  zoneName: string | null;
  cost: number | null;
  deliveryTime: string | null;
  freeShippingOver: number | null;
}

export interface CartQuote {
  lines: PricedLine[];
  /** Γραμμές που δεν βρέθηκαν ή δεν έχουν πλέον τιμή */
  removed: { productId: string; variantKey: string | null }[];
  subtotal: number;
  totalWeight: number;
  minOrderAmount: number;
  meetsMinimum: boolean;
  allowOwnCourier: boolean;
  shipping: ShippingQuote | null;
  total: number | null;
}

export const MAX_QTY = 999;
