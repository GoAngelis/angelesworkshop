import "server-only";
import { cache } from "react";
import { sanity } from "@/sanity/lib/client";
import type { ShippingZone } from "./shipping-calc";

export interface ShopSettings {
  minOrderAmount: number;
  allowOwnCourier: boolean;
  requireViesForEu: boolean;
  notificationEmail: string;
}

const DEFAULTS: ShopSettings = {
  minOrderAmount: 50,
  allowOwnCourier: true,
  requireViesForEu: true,
  notificationEmail: "angelesworkshop.b2b@gmail.com",
};

export const getShopSettings = cache(async (): Promise<ShopSettings> => {
  const s = await sanity
    .fetch<Partial<ShopSettings> | null>(
      `*[_id == "shopSettings"][0]{minOrderAmount, allowOwnCourier, requireViesForEu, notificationEmail}`,
    )
    .catch(() => null);
  return {
    minOrderAmount: s?.minOrderAmount ?? DEFAULTS.minOrderAmount,
    allowOwnCourier: s?.allowOwnCourier ?? DEFAULTS.allowOwnCourier,
    requireViesForEu: s?.requireViesForEu ?? DEFAULTS.requireViesForEu,
    notificationEmail: s?.notificationEmail || DEFAULTS.notificationEmail,
  };
});

export const getShippingZones = cache(async (locale: string): Promise<ShippingZone[]> => {
  return sanity.fetch<ShippingZone[]>(
    `*[_type == "shippingZone" && active != false]{
      _id, name, isDefault, countries, packagingWeight,
      "rates": rates[]{maxWeight, price},
      heavyBase, heavyPerKg, freeShippingOver,
      "deliveryTime": select($locale == "en" && defined(deliveryTimeEn) => deliveryTimeEn, deliveryTime)
    }`,
    { locale },
  );
});
