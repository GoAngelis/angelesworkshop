import { defineArrayMember, defineField, defineType } from "sanity";
import { slugify } from "../lib/slugify";

// Τα ονόματα των πεδίων είναι ίδια με το παλιό site, ώστε τα 282 υπάρχοντα
// προϊόντα να δουλεύουν χωρίς καμία μετατροπή. Νέα είναι μόνο τα αγγλικά πεδία.
export const product = defineType({
  name: "product",
  title: "Προϊόντα",
  type: "document",
  groups: [
    { name: "basic", title: "Βασικά", default: true },
    { name: "price", title: "Τιμές & παραλλαγές" },
    { name: "content", title: "Περιγραφή" },
    { name: "english", title: "English" },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Όνομα Προϊόντος",
      type: "string",
      group: "basic",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "URL Slug",
      type: "slug",
      group: "basic",
      options: { source: "name", slugify, maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "sku",
      title: "Γενικό SKU (Main SKU)",
      type: "string",
      group: "basic",
    }),
    defineField({
      name: "categories",
      title: "Κατηγορίες Προϊόντος",
      type: "array",
      group: "basic",
      of: [defineArrayMember({ type: "reference", to: [{ type: "category" }] })],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "theme",
      title: "Θέμα (Αγιογραφία)",
      type: "string",
      group: "basic",
      options: {
        list: [
          { title: "Άγιοι", value: "agioi" },
          { title: "Παναγία", value: "panagia" },
          { title: "Παραστάσεις", value: "parastaseis" },
          { title: "Χριστός", value: "christos" },
        ],
        layout: "dropdown",
      },
    }),
    defineField({
      name: "mainImage",
      title: "Κύρια Φωτογραφία",
      type: "image",
      group: "basic",
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "gallery",
      title: "Gallery Φωτογραφιών",
      type: "array",
      group: "basic",
      of: [defineArrayMember({ type: "image", options: { hotspot: true } })],
    }),
    defineField({
      name: "searchKeywords",
      title: "Λέξεις Κλειδιά Αναζήτησης",
      description:
        "Προαιρετικό. Η αναζήτηση βρίσκει ήδη το προϊόν με όνομα, κωδικό, κατηγορία και θέμα, με ή χωρίς τόνους και σε greeklish. Εδώ βάλτε μόνο επιπλέον λέξεις (π.χ. συνώνυμα ή «δώρο βάπτισης»).",
      type: "text",
      rows: 2,
      group: "basic",
    }),

    // ---------- Τιμές ----------
    defineField({
      name: "price",
      title: "Βασική Τιμή (€)",
      description: "Για προϊόντα χωρίς παραλλαγές. Αν υπάρχουν παραλλαγές, ισχύει η τιμή της παραλλαγής.",
      type: "number",
      group: "price",
      validation: (rule) => rule.min(0).precision(2),
    }),
    defineField({
      name: "weight",
      title: "Βάρος (gr)",
      description: "Για προϊόντα χωρίς παραλλαγές. Χρειάζεται για τα μεταφορικά.",
      type: "number",
      group: "price",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "dimensions",
      title: "Διαστάσεις (cm)",
      type: "string",
      group: "price",
      placeholder: "π.χ. 20 x 15 cm",
    }),
    defineField({
      name: "variants",
      title: "Παραλλαγές",
      type: "array",
      group: "price",
      of: [defineArrayMember({ type: "productVariant" })],
      validation: (rule) =>
        rule.custom((variants, context) => {
          const list = (variants as { variantPrice?: number }[] | undefined) ?? [];
          const base = (context.document as { price?: number } | undefined)?.price;
          if (list.length === 0 && !(base && base > 0)) {
            return "Χωρίς τιμή ή παραλλαγές το προϊόν δεν μπορεί να αγοραστεί";
          }
          if (list.some((v) => !(v.variantPrice && v.variantPrice > 0))) {
            return "Κάποια παραλλαγή δεν έχει τιμή";
          }
          return true;
        }).warning(),
    }),

    // ---------- Περιγραφή ----------
    defineField({
      name: "shortDescription",
      title: "Σύντομη Περιγραφή",
      type: "text",
      rows: 3,
      group: "content",
    }),
    defineField({
      name: "longDescription",
      title: "Κύρια Περιγραφή",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "block" })],
    }),

    // ---------- English ----------
    defineField({
      name: "translationRequestedAt",
      title: "Αίτημα μετάφρασης",
      type: "datetime",
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: "nameEn",
      title: "Product name (English)",
      description: "Αν μείνει κενό, το αγγλικό site δείχνει το ελληνικό όνομα.",
      type: "string",
      group: "english",
    }),
    defineField({
      name: "shortDescriptionEn",
      title: "Short description (English)",
      type: "text",
      rows: 3,
      group: "english",
    }),
    defineField({
      name: "longDescriptionEn",
      title: "Main description (English)",
      type: "array",
      group: "english",
      of: [defineArrayMember({ type: "block" })],
    }),
  ],
  orderings: [
    { title: "Όνομα", name: "nameAsc", by: [{ field: "name", direction: "asc" }] },
    { title: "SKU", name: "skuAsc", by: [{ field: "sku", direction: "asc" }] },
  ],
  preview: {
    select: { title: "name", subtitle: "sku", media: "mainImage", en: "nameEn" },
    prepare: ({ title, subtitle, media, en }) => ({
      title,
      subtitle: [subtitle, en ? "EN ✓" : "EN –"].filter(Boolean).join(" · "),
      media,
    }),
  },
});
