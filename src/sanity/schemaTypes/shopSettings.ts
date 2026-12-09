import { defineArrayMember, defineField, defineType } from "sanity";

export const SHOP_SETTINGS_ID = "shopSettings";

// Μοναδικό έγγραφο με τις γενικές ρυθμίσεις του καταστήματος.
export const shopSettings = defineType({
  name: "shopSettings",
  title: "Ρυθμίσεις καταστήματος",
  type: "document",
  fields: [
    defineField({
      name: "minOrderAmount",
      title: "Ελάχιστη παραγγελία (€)",
      description: "Αξία προϊόντων χωρίς μεταφορικά.",
      type: "number",
      initialValue: 50,
      validation: (r) => r.required().min(0),
    }),
    defineField({
      name: "allowOwnCourier",
      title: "Επιτρέπεται αποστολή με courier του πελάτη",
      description: "Ο πελάτης επιλέγει «δική μου μεταφορική» και δεν χρεώνεται μεταφορικά.",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "requireViesForEu",
      title: "Υποχρεωτικό έγκυρο VAT στο VIES για πελάτες ΕΕ (εκτός Ελλάδας)",
      description:
        "Αν είναι τσεκαρισμένο, η εγγραφή απορρίπτεται όταν το VIES απαντά ότι το VAT δεν είναι έγκυρο. Αν το VIES δεν απαντά, η εγγραφή γίνεται δεκτή με σημείωση.",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "notificationEmail",
      title: "Email για ειδοποιήσεις",
      description: "Εδώ έρχονται οι νέες αιτήσεις εγγραφής και οι νέες παραγγελίες.",
      type: "string",
      initialValue: "angelesworkshop.b2b@gmail.com",
      validation: (r) => r.email(),
    }),
    defineField({
      name: "translationGlossary",
      title: "Γλωσσάριο μετάφρασης (DeepL)",
      description:
        "Πώς μεταφράζονται πάντα συγκεκριμένοι όροι στα αγγλικά. Γράψτε τον όρο όπως εμφανίζεται στα ονόματα (π.χ. «Χρυσοτυπία»)· η κεφαλαία μορφή («ΧΡΥΣΟΤΥΠΙΑ») προστίθεται αυτόματα.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "term",
          fields: [
            defineField({ name: "el", title: "Ελληνικά", type: "string", validation: (r) => r.required() }),
            defineField({ name: "en", title: "English", type: "string", validation: (r) => r.required() }),
          ],
          preview: {
            select: { el: "el", en: "en" },
            prepare: ({ el, en }) => ({ title: `${el ?? ""} → ${en ?? ""}` }),
          },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Ρυθμίσεις καταστήματος" }) },
});
