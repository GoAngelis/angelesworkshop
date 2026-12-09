import "server-only";
import { sanity } from "@/sanity/lib/client";
import { sized } from "@/sanity/lib/image";
import { getShippingZones, getShopSettings } from "./shop";
import { shippingCost, zoneForCountry } from "./shipping-calc";
import { MAX_QTY, type CartLine, type CartQuote, type PricedLine } from "./cart-types";

interface PricingProduct {
  _id: string;
  name: string;
  nameEn?: string | null;
  sku?: string | null;
  slug?: string | null;
  price?: number | null;
  weight?: number | null;
  imageUrl?: string | null;
  variants?: {
    _key: string;
    variantTitle?: string | null;
    variantTitleEn?: string | null;
    variantSku?: string | null;
    variantPrice?: number | null;
    variantWeight?: number | null;
  }[] | null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// Καθαρίζει ό,τι στείλει ο browser: μόνο έγκυρα ids, ακέραιες ποσότητες 1–999, χωρίς διπλές γραμμές
export function sanitizeLines(input: unknown): Pick<CartLine, "productId" | "variantKey" | "quantity">[] {
  if (!Array.isArray(input)) return [];
  const merged = new Map<string, { productId: string; variantKey: string | null; quantity: number }>();
  for (const raw of input.slice(0, 200)) {
    const productId = typeof raw?.productId === "string" ? raw.productId : null;
    const variantKey = typeof raw?.variantKey === "string" ? raw.variantKey : null;
    const qty = Math.floor(Number(raw?.quantity));
    if (!productId || !/^[\w.-]+$/.test(productId) || productId.startsWith("drafts.")) continue;
    if (!Number.isFinite(qty) || qty < 1) continue;
    const key = `${productId}::${variantKey ?? ""}`;
    const prev = merged.get(key);
    merged.set(key, { productId, variantKey, quantity: Math.min(MAX_QTY, (prev?.quantity ?? 0) + qty) });
  }
  return [...merged.values()];
}

/** Τιμολογεί το καλάθι με τις τιμές του Sanity και υπολογίζει μεταφορικά. */
export async function quoteCart(
  rawLines: unknown,
  opts: { locale: string; country: string | null; ownCourier: boolean },
): Promise<CartQuote> {
  const lines = sanitizeLines(rawLines);
  const ids = [...new Set(lines.map((l) => l.productId))];
  const [settings, zones, products] = await Promise.all([
    getShopSettings(),
    getShippingZones(opts.locale),
    ids.length
      ? sanity.fetch<PricingProduct[]>(
          `*[_type == "product" && _id in $ids]{
            _id, name, nameEn, sku, "slug": slug.current, price, weight,
            "imageUrl": coalesce(mainImage.asset->url, gallery[0].asset->url),
            variants[]{_key, variantTitle, variantTitleEn, variantSku, variantPrice, variantWeight}
          }`,
          { ids },
        )
      : Promise.resolve([] as PricingProduct[]),
  ]);
  const byId = new Map(products.map((p) => [p._id, p]));
  const en = opts.locale === "en";

  const priced: PricedLine[] = [];
  const removed: CartQuote["removed"] = [];

  for (const l of lines) {
    const p = byId.get(l.productId);
    const hasVariants = !!p?.variants?.length;
    const v = l.variantKey ? p?.variants?.find((x) => x._key === l.variantKey) : null;
    // Προϊόν με παραλλαγές θέλει υποχρεωτικά παραλλαγή· χωρίς παραλλαγές, όχι
    const unitPrice = !p ? null : hasVariants ? (v ? v.variantPrice : null) : l.variantKey ? null : p.price;

    if (!p || unitPrice == null || !(unitPrice > 0)) {
      removed.push({ productId: l.productId, variantKey: l.variantKey });
      continue;
    }
    const unitWeight = Number(v?.variantWeight ?? p.weight ?? 0) || 0;
    priced.push({
      productId: p._id,
      variantKey: v?._key ?? null,
      quantity: l.quantity,
      title: (en && p.nameEn) || p.name,
      variantTitle: v ? (en && v.variantTitleEn) || v.variantTitle || null : null,
      sku: v?.variantSku || p.sku || null,
      slug: p.slug ?? null,
      imageUrl: sized(p.imageUrl, 160),
      unitPrice: round2(unitPrice),
      lineTotal: round2(unitPrice * l.quantity),
      weight: unitWeight * l.quantity,
    });
  }

  const subtotal = round2(priced.reduce((s, l) => s + l.lineTotal, 0));
  const totalWeight = priced.reduce((s, l) => s + l.weight, 0);
  const ownCourier = opts.ownCourier && settings.allowOwnCourier;

  let shipping: CartQuote["shipping"] = null;
  if (opts.country) {
    if (ownCourier) {
      shipping = { zoneName: null, cost: 0, deliveryTime: null, freeShippingOver: null };
    } else {
      const zone = zoneForCountry(zones, opts.country);
      shipping = {
        zoneName: zone?.name ?? null,
        cost: zone ? shippingCost(zone, totalWeight, subtotal) : null,
        deliveryTime: zone?.deliveryTime ?? null,
        freeShippingOver: zone?.freeShippingOver ?? null,
      };
    }
  }

  return {
    lines: priced,
    removed,
    subtotal,
    totalWeight,
    minOrderAmount: settings.minOrderAmount,
    meetsMinimum: subtotal >= settings.minOrderAmount,
    allowOwnCourier: settings.allowOwnCourier,
    shipping,
    total: shipping?.cost != null ? round2(subtotal + shipping.cost) : null,
  };
}
