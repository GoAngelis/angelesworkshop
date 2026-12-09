import { defineArrayMember, defineField, defineType } from "sanity";

// Μια ζώνη = ομάδα χωρών με τον ίδιο τιμοκατάλογο μεταφορικών.
// Υπολογισμός: συνολικό βάρος προϊόντων + βάρος συσκευασίας →
//   · αν χωράει σε κλίμακα: η τιμή της πρώτης κλίμακας που το χωράει
//   · αν είναι βαρύτερο από την τελευταία κλίμακα: «πάγιο» + «ανά κιλό» × κιλά (στρογγυλοποίηση προς τα πάνω)
export const shippingZone = defineType({
  name: "shippingZone",
  title: "Ζώνες αποστολής",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Όνομα ζώνης",
      description: "Εσωτερικό όνομα, π.χ. «Ελλάδα», «ΕΕ – Ζώνη 1»",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "active",
      title: "Ενεργή",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "isDefault",
      title: "Ζώνη για όλες τις υπόλοιπες χώρες",
      description: "Τσεκάρετε σε ΜΙΑ ζώνη. Χρησιμοποιείται για όσες χώρες δεν ανήκουν σε άλλη ζώνη.",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "countries",
      title: "Χώρες",
      description: "Κωδικοί 2 κεφαλαίων λατινικών γραμμάτων: GR, CY, DE, US… Γράψτε και πατήστε Enter.",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
      validation: (r) =>
        r.custom((codes, context) => {
          const list = (codes as string[] | undefined) ?? [];
          const isDefault = (context.document as { isDefault?: boolean } | undefined)?.isDefault;
          if (!list.length && !isDefault) return "Βάλτε τουλάχιστον μία χώρα";
          const wrong = list.filter((c) => !/^[A-Z]{2}$/.test(c));
          return wrong.length ? `Λάθος κωδικοί: ${wrong.join(", ")}` : true;
        }),
    }),
    defineField({
      name: "packagingWeight",
      title: "Βάρος συσκευασίας (gr)",
      description: "Προστίθεται στο βάρος των προϊόντων (π.χ. 150 gr για κουτί και αεροπλάστ).",
      type: "number",
      initialValue: 0,
      validation: (r) => r.min(0),
    }),
    defineField({
      name: "rates",
      title: "Κλίμακες βάρους",
      description: "Από το ελαφρύτερο στο βαρύτερο. Π.χ. «έως 500 gr → 4 €».",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "rate",
          fields: [
            defineField({ name: "maxWeight", title: "Έως (gr)", type: "number", validation: (r) => r.required().min(1) }),
            defineField({ name: "price", title: "Κόστος (€)", type: "number", validation: (r) => r.required().min(0).precision(2) }),
          ],
          preview: {
            select: { w: "maxWeight", p: "price" },
            prepare: ({ w, p }) => ({ title: `έως ${w ?? "?"} gr → ${p != null ? Number(p).toFixed(2) : "?"} €` }),
          },
        }),
      ],
      validation: (r) =>
        r.required().min(1).custom((rates) => {
          const w = ((rates as { maxWeight?: number }[] | undefined) ?? []).map((x) => x.maxWeight ?? 0);
          return w.every((v, i) => i === 0 || v > w[i - 1]) || "Βάλτε τις κλίμακες από το ελαφρύτερο στο βαρύτερο";
        }),
    }),
    defineField({
      name: "heavyBase",
      title: "Πάνω από την τελευταία κλίμακα: πάγιο (€)",
      description: "Για δέματα βαρύτερα από την τελευταία κλίμακα.",
      type: "number",
      validation: (r) => r.min(0).precision(2),
    }),
    defineField({
      name: "heavyPerKg",
      title: "Πάνω από την τελευταία κλίμακα: ανά κιλό (€)",
      description: "Πολλαπλασιάζεται με το συνολικό βάρος σε κιλά (στρογγυλοποίηση προς τα πάνω).",
      type: "number",
      validation: (r) => r.min(0).precision(2),
    }),
    defineField({
      name: "freeShippingOver",
      title: "Δωρεάν μεταφορικά για παραγγελίες άνω των (€)",
      description: "Αφήστε κενό αν δεν υπάρχει δωρεάν αποστολή σε αυτή τη ζώνη.",
      type: "number",
      validation: (r) => r.min(0).precision(2),
    }),
    defineField({
      name: "deliveryTime",
      title: "Χρόνος παράδοσης (ελληνικά)",
      description: "Εμφανίζεται στον πελάτη, π.χ. «2–4 εργάσιμες»",
      type: "string",
    }),
    defineField({
      name: "deliveryTimeEn",
      title: "Delivery time (English)",
      type: "string",
    }),
  ],
  preview: {
    select: { name: "name", countries: "countries", isDefault: "isDefault", active: "active" },
    prepare: ({ name, countries, isDefault, active }) => ({
      title: `${active === false ? "⛔ " : ""}${name}`,
      subtitle: isDefault ? "Όλες οι υπόλοιπες χώρες" : ((countries as string[] | undefined) ?? []).join(", "),
    }),
  },
});
