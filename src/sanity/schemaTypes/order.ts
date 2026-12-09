import { defineArrayMember, defineField, defineType } from "sanity";

export const ORDER_STATUSES = [
  { title: "Αναμονή πληρωμής 💳", value: "pending_payment" },
  { title: "Πληρωμένη – προς επεξεργασία ⏳", value: "processing" },
  { title: "Απεστάλη 🚚", value: "shipped" },
  { title: "Παραδόθηκε ✅", value: "delivered" },
  { title: "Ακυρώθηκε ❌", value: "cancelled" },
];

// Οι παραγγελίες δημιουργούνται από τον server τη στιγμή της πληρωμής.
// Ό,τι αφορά ποσά είναι μόνο για ανάγνωση, για να μην αλλοιωθεί κατά λάθος.
export const order = defineType({
  name: "order",
  title: "Παραγγελίες",
  type: "document",
  groups: [
    { name: "status", title: "Κατάσταση", default: true },
    { name: "customer", title: "Πελάτης" },
    { name: "items", title: "Προϊόντα & ποσά" },
  ],
  fields: [
    defineField({
      name: "status",
      title: "Κατάσταση Παραγγελίας",
      type: "string",
      group: "status",
      options: { list: ORDER_STATUSES, layout: "radio" },
      initialValue: "pending_payment",
    }),
    defineField({
      name: "trackingNumber",
      title: "Αριθμός Αποστολής (Tracking)",
      type: "string",
      group: "status",
    }),
    defineField({ name: "orderNumber", title: "Αριθμός Παραγγελίας", type: "string", group: "status", readOnly: true }),
    defineField({ name: "orderDate", title: "Ημερομηνία Παραγγελίας", type: "datetime", group: "status", readOnly: true }),
    defineField({ name: "paidAt", title: "Πληρώθηκε στις", type: "datetime", group: "status", readOnly: true }),
    defineField({ name: "notes", title: "Σημειώσεις Παραγγελίας", type: "text", group: "status" }),

    // ---------- Πελάτης ----------
    defineField({
      name: "customer",
      title: "Λογαριασμός πελάτη",
      type: "reference",
      to: [{ type: "user" }],
      group: "customer",
      readOnly: true,
      weak: true,
    }),
    defineField({ name: "customerName", title: "Ονοματεπώνυμο Πελάτη", type: "string", group: "customer" }),
    defineField({ name: "companyName", title: "Επωνυμία", type: "string", group: "customer" }),
    defineField({ name: "afm", title: "ΑΦΜ / VAT", type: "string", group: "customer" }),
    defineField({ name: "email", title: "Email", type: "string", group: "customer" }),
    defineField({ name: "phone", title: "Τηλέφωνο", type: "string", group: "customer" }),
    defineField({
      name: "shippingAddress",
      title: "Διεύθυνση Αποστολής",
      type: "object",
      group: "customer",
      fields: [
        { name: "street", title: "Οδός & Αριθμός", type: "string" },
        { name: "city", title: "Πόλη", type: "string" },
        { name: "zipCode", title: "Τ.Κ.", type: "string" },
        { name: "country", title: "Χώρα", type: "string" },
        { name: "countryCode", title: "Κωδικός χώρας", type: "string" },
      ],
    }),
    defineField({ name: "locale", title: "Γλώσσα", type: "string", group: "customer", readOnly: true }),

    // ---------- Προϊόντα ----------
    defineField({
      name: "items",
      title: "Προϊόντα Παραγγελίας",
      type: "array",
      group: "items",
      readOnly: true,
      of: [
        defineArrayMember({
          type: "object",
          name: "orderItem",
          fields: [
            { name: "productName", title: "Προϊόν", type: "string" },
            { name: "variantTitle", title: "Παραλλαγή", type: "string" },
            { name: "sku", title: "SKU", type: "string" },
            { name: "quantity", title: "Ποσότητα", type: "number" },
            { name: "price", title: "Τιμή Μονάδας", type: "number" },
            { name: "lineTotal", title: "Σύνολο γραμμής", type: "number" },
            { name: "product", title: "Προϊόν (σύνδεσμος)", type: "reference", to: [{ type: "product" }], weak: true },
          ],
          preview: {
            select: { name: "productName", variant: "variantTitle", qty: "quantity", total: "lineTotal", sku: "sku" },
            prepare: ({ name, variant, qty, total, sku }) => ({
              title: `${qty} × ${name}${variant ? ` (${variant})` : ""}`,
              subtitle: `${sku ?? ""} · ${Number(total ?? 0).toFixed(2)} €`,
            }),
          },
        }),
      ],
    }),
    defineField({ name: "subtotal", title: "Αξία προϊόντων (€)", type: "number", group: "items", readOnly: true }),
    defineField({ name: "shippingCost", title: "Μεταφορικά (€)", type: "number", group: "items", readOnly: true }),
    defineField({
      name: "shippingMethod",
      title: "Τρόπος αποστολής",
      type: "string",
      group: "items",
      readOnly: true,
      options: {
        list: [
          { title: "Με τη δική μας αποστολή", value: "standard" },
          { title: "Με courier του πελάτη", value: "own_courier" },
        ],
      },
    }),
    defineField({ name: "shippingZone", title: "Ζώνη αποστολής", type: "string", group: "items", readOnly: true }),
    defineField({ name: "totalWeight", title: "Συνολικό βάρος (gr)", type: "number", group: "items", readOnly: true }),
    defineField({ name: "totalPrice", title: "Συνολικό Ποσό (€)", type: "number", group: "items", readOnly: true }),
    defineField({ name: "paymentIntentId", title: "Stripe Payment ID", type: "string", group: "items", readOnly: true }),
  ],
  orderings: [{ title: "Νεότερες πρώτα", name: "dateDesc", by: [{ field: "orderDate", direction: "desc" }] }],
  preview: {
    select: { name: "customerName", company: "companyName", number: "orderNumber", status: "status", total: "totalPrice" },
    prepare: ({ name, company, number, status, total }) => {
      const icon: Record<string, string> = {
        pending_payment: "💳",
        processing: "⏳",
        shipped: "🚚",
        delivered: "✅",
        cancelled: "❌",
      };
      return {
        title: `${icon[status] ?? ""} ${company || name || "—"}`,
        subtitle: `#${number ?? ""} · ${Number(total ?? 0).toFixed(2)} €`,
      };
    },
  },
});
