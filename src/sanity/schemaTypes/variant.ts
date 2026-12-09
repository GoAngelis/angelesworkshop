import { defineField, defineType } from "sanity";

export const variant = defineType({
  name: "productVariant",
  title: "Παραλλαγή Προϊόντος",
  type: "object",
  fields: [
    defineField({ name: "variantTitle", title: "Τίτλος Παραλλαγής", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "variantTitleEn",
      title: "Variant title (English)",
      description: "Μόνο αν διαφέρει από τον ελληνικό (π.χ. «Μεγάλη» → «Large»).",
      type: "string",
    }),
    defineField({ name: "variantSku", title: "SKU Παραλλαγής", type: "string" }),
    defineField({
      name: "variantPrice",
      title: "Τιμή Παραλλαγής (€)",
      type: "number",
      validation: (r) => r.required().min(0).precision(2),
    }),
    defineField({ name: "variantWeight", title: "Βάρος (gr)", type: "number", validation: (r) => r.min(0) }),
    defineField({ name: "variantDimensions", title: "Διαστάσεις (cm)", type: "string" }),
    defineField({ name: "variantImage", title: "Φωτογραφία Παραλλαγής", type: "image" }),
  ],
  preview: {
    select: { title: "variantTitle", sku: "variantSku", price: "variantPrice", media: "variantImage" },
    prepare: ({ title, sku, price, media }) => ({
      title,
      subtitle: [sku, price != null ? `${Number(price).toFixed(2)} €` : "χωρίς τιμή"].filter(Boolean).join(" · "),
      media,
    }),
  },
});
