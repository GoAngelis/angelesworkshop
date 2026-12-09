// Καθαρός υπολογισμός μεταφορικών (χωρίς βάση δεδομένων), για να ελέγχεται εύκολα.

export interface ShippingZone {
  _id: string;
  name: string;
  isDefault?: boolean | null;
  countries?: string[] | null;
  packagingWeight?: number | null;
  rates?: { maxWeight: number; price: number }[] | null;
  heavyBase?: number | null;
  heavyPerKg?: number | null;
  freeShippingOver?: number | null;
  deliveryTime?: string | null;
}

export function zoneForCountry(zones: ShippingZone[], country: string): ShippingZone | null {
  return (
    zones.find((z) => z.countries?.includes(country)) ??
    zones.find((z) => z.isDefault) ??
    null
  );
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * @param productWeight βάρος προϊόντων σε γραμμάρια
 * @param subtotal αξία προϊόντων σε €
 * @returns κόστος σε € ή null αν η ζώνη δεν έχει κλίμακες
 */
export function shippingCost(zone: ShippingZone, productWeight: number, subtotal: number): number | null {
  if (zone.freeShippingOver != null && zone.freeShippingOver > 0 && subtotal >= zone.freeShippingOver) return 0;

  const rates = [...(zone.rates ?? [])].sort((a, b) => a.maxWeight - b.maxWeight);
  if (!rates.length) return null;

  const weight = Math.max(0, productWeight) + (zone.packagingWeight ?? 0);
  const bracket = rates.find((r) => weight <= r.maxWeight);
  if (bracket) return round2(bracket.price);

  // Βαρύτερο από την τελευταία κλίμακα
  const kg = Math.ceil(weight / 1000);
  const base = zone.heavyBase ?? rates[rates.length - 1].price;
  return round2(base + kg * (zone.heavyPerKg ?? 0));
}
