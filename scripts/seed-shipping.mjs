// Δημιουργεί στο Sanity τις ζώνες αποστολής και τις ρυθμίσεις καταστήματος,
// με τις τιμές που είχε το παλιό site (src/utils/shipping.ts, τιμοκατάλογος ΕΛΤΑ).
//
//   npm run seed:shipping            → δημιουργεί μόνο όσα δεν υπάρχουν ήδη
//   npm run seed:shipping -- --force → αντικαθιστά τις ζώνες με τις αρχικές τιμές
import { createClient } from "@sanity/client";

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "wj3g4ei8",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2025-05-01",
  token: process.env.SANITY_API_WRITE_TOKEN,
  useCdn: false,
});

if (!process.env.SANITY_API_WRITE_TOKEN) {
  console.error("Λείπει το SANITY_API_WRITE_TOKEN από το .env.local");
  process.exit(1);
}

const force = process.argv.includes("--force");
const rates = (pairs) => pairs.map(([maxWeight, price], i) => ({ _key: `r${i}`, _type: "rate", maxWeight, price }));

const zones = [
  {
    _id: "shippingZone-gr",
    name: "Ελλάδα",
    countries: ["GR"],
    packagingWeight: 0,
    rates: rates([[200, 3.2], [1000, 5], [2000, 8]]),
    heavyBase: 10,
    heavyPerKg: 0,
    freeShippingOver: 100,
    deliveryTime: "1–3 εργάσιμες",
    deliveryTimeEn: "1–3 business days",
  },
  {
    _id: "shippingZone-eu",
    name: "Ζώνη 1 – Ευρώπη",
    countries: ["AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GB", "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK"],
    packagingWeight: 150,
    rates: rates([[100, 10.5], [250, 12.5], [500, 16.5], [1000, 24.5], [2000, 35]]),
    heavyBase: 18,
    heavyPerKg: 4,
    deliveryTime: "4–8 εργάσιμες",
    deliveryTimeEn: "4–8 business days",
  },
  {
    _id: "shippingZone-z2",
    name: "Ζώνη 2 – ΗΠΑ, Καναδάς, Ελβετία, Νορβηγία, Ισλανδία, Τουρκία",
    countries: ["US", "CA", "CH", "IS", "NO", "TR"],
    packagingWeight: 150,
    rates: rates([[100, 11.5], [250, 14.5], [500, 19.5], [1000, 29.5], [2000, 42]]),
    heavyBase: 25,
    heavyPerKg: 5.5,
    deliveryTime: "7–15 εργάσιμες",
    deliveryTimeEn: "7–15 business days",
  },
  {
    _id: "shippingZone-world",
    name: "Ζώνη 3 – Υπόλοιπος κόσμος",
    isDefault: true,
    countries: ["AU", "NZ", "JP", "BR", "ZA"],
    packagingWeight: 150,
    rates: rates([[100, 12.5], [250, 16.5], [500, 21.5], [1000, 33], [2000, 49.5]]),
    heavyBase: 32,
    heavyPerKg: 6.5,
    deliveryTime: "10–20 εργάσιμες",
    deliveryTimeEn: "10–20 business days",
  },
];

const settings = {
  _id: "shopSettings",
  _type: "shopSettings",
  minOrderAmount: 50,
  allowOwnCourier: true,
  requireViesForEu: true,
  notificationEmail: "angelesworkshop.b2b@gmail.com",
};

const tx = client.transaction();
for (const z of zones) {
  const doc = { _type: "shippingZone", active: true, isDefault: false, ...z };
  if (force) tx.createOrReplace(doc);
  else tx.createIfNotExists(doc);
}
tx.createIfNotExists(settings);
// Προτεινόμενο γλωσσάριο μετάφρασης (μόνο αν δεν υπάρχει ήδη· αλλάζει στο Studio)
const glossary = [
  ["Χρυσοτυπία", "Gold-Foil Print"],
  ["Χρυσοτυπίες", "Gold-Foil Prints"],
  ["Μεταξοτυπία", "Silkscreen Print"],
  ["Ένσκαπτη", "Recessed"],
  ["Ένσκαπτες", "Recessed"],
  ["Πελεκητή", "Hand-Hewn"],
  ["Πελεκητές", "Hand-Hewn"],
  ["Πελεκητά", "Hand-Hewn"],
  ["Τρέσα", "Braid Trim"],
  ["Οβάλ", "Oval"],
  ["Μαγνητάκι", "Magnet"],
  ["Μαγνητάκια", "Magnets"],
  ["Πάπυρος", "Papyrus"],
  ["Επιτραπέζια", "Tabletop"],
  ["Επιτραπέζιες", "Tabletop"],
  ["Κρεμαστά", "Hanging"],
  ["Δίπτυχο", "Diptych"],
  ["Τρίπτυχο", "Triptych"],
  ["Μπρελόκ", "Keychain"],
  ["Σταυρουδάκι", "Small Cross"],
  ["Εικονάκια", "Small Icons"],
  ["Παναγία", "Virgin Mary"],
].map(([el, en], i) => ({ _key: `g${i}`, _type: "term", el, en }));
tx.patch("shopSettings", (p) => p.setIfMissing({ translationGlossary: glossary }));
await tx.commit();

console.log(`OK: ${zones.length} ζώνες αποστολής${force ? " (αντικαταστάθηκαν)" : ""}, ρυθμίσεις καταστήματος και γλωσσάριο μετάφρασης.`);
