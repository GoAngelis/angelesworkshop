import { defineField, defineType } from "sanity";

// Οι B2B πελάτες. Τα πεδία του παλιού site μένουν ίδια (username, afm, country,
// isApproved κλπ.). Νέα: κωδικός χώρας και το αποτέλεσμα του ελέγχου ΑΦΜ/VIES.
export const user = defineType({
  name: "user",
  title: "B2B Πελάτες",
  type: "document",
  groups: [
    { name: "account", title: "Λογαριασμός", default: true },
    { name: "vat", title: "Έλεγχος ΑΦΜ / VAT" },
  ],
  fields: [
    defineField({
      name: "isApproved",
      title: "Έγκριση Λογαριασμού (B2B)",
      description: "Μόνο οι εγκεκριμένοι πελάτες βλέπουν τιμές και μπορούν να παραγγείλουν. Αν το ξετσεκάρετε, ο πελάτης χάνει αμέσως την πρόσβαση.",
      type: "boolean",
      group: "account",
      initialValue: false,
    }),
    defineField({
      name: "approvalEmailSentAt",
      title: "Email έγκρισης στάλθηκε",
      description: "Συμπληρώνεται αυτόματα όταν δημοσιεύετε τον πελάτη ως εγκεκριμένο για πρώτη φορά.",
      type: "datetime",
      group: "account",
      readOnly: true,
      hidden: ({ document }) => !document?.approvalEmailSentAt,
    }),
    defineField({ name: "companyName", title: "Επωνυμία Εταιρείας", type: "string", group: "account" }),
    defineField({ name: "fullName", title: "Ονοματεπώνυμο", type: "string", group: "account" }),
    defineField({ name: "username", title: "Username", type: "string", group: "account", validation: (r) => r.required() }),
    defineField({ name: "email", title: "Email", type: "string", group: "account" }),
    defineField({ name: "phone", title: "Τηλέφωνο", type: "string", group: "account" }),
    defineField({
      name: "countryCode",
      title: "Χώρα (κωδικός)",
      description: "Διεθνής κωδικός 2 γραμμάτων, π.χ. GR, DE, US",
      type: "string",
      group: "account",
    }),
    defineField({
      name: "country",
      title: "Χώρα (όπως τη δήλωσε)",
      type: "string",
      group: "account",
    }),
    defineField({ name: "afm", title: "ΑΦΜ / VAT number", type: "string", group: "account" }),
    defineField({
      name: "locale",
      title: "Γλώσσα πελάτη",
      type: "string",
      group: "account",
      options: { list: [{ title: "Ελληνικά", value: "el" }, { title: "English", value: "en" }] },
    }),
    defineField({
      name: "password",
      title: "Password (Hashed)",
      type: "string",
      hidden: true,
      readOnly: true,
    }),
    // Κρυφά: επαναφορά κωδικού και ακύρωση παλιών συνδέσεων
    defineField({ name: "resetTokenHash", type: "string", hidden: true, readOnly: true }),
    defineField({ name: "resetTokenExpires", type: "datetime", hidden: true, readOnly: true }),
    defineField({ name: "sessionVersion", type: "number", hidden: true, readOnly: true }),
    defineField({
      name: "passwordChangedAt",
      title: "Τελευταία αλλαγή κωδικού",
      type: "datetime",
      group: "account",
      readOnly: true,
    }),
    defineField({
      name: "vatCheck",
      title: "Αποτέλεσμα ελέγχου",
      description: "Συμπληρώνεται αυτόματα κατά την εγγραφή.",
      type: "object",
      group: "vat",
      readOnly: true,
      fields: [
        defineField({
          name: "status",
          title: "Αποτέλεσμα",
          type: "string",
          options: {
            list: [
              { title: "✅ Έγκυρο στο VIES", value: "valid" },
              { title: "☑️ Σωστή μορφή (εκτός VIES)", value: "format_ok" },
              { title: "❌ Άκυρο στο VIES", value: "invalid" },
              { title: "⚠️ Το VIES δεν απάντησε", value: "unavailable" },
              { title: "🌍 Εκτός ΕΕ – χειροκίνητος έλεγχος", value: "not_eu" },
            ],
          },
        }),
        defineField({ name: "name", title: "Επωνυμία κατά VIES", type: "string" }),
        defineField({ name: "address", title: "Διεύθυνση κατά VIES", type: "text", rows: 2 }),
        defineField({ name: "checkedAt", title: "Ημερομηνία ελέγχου", type: "datetime" }),
      ],
    }),
  ],
  orderings: [{ title: "Νεότεροι πρώτα", name: "createdDesc", by: [{ field: "_createdAt", direction: "desc" }] }],
  preview: {
    select: {
      company: "companyName",
      name: "fullName",
      username: "username",
      approved: "isApproved",
      country: "countryCode",
      vat: "vatCheck.status",
    },
    prepare: ({ company, name, username, approved, country, vat }) => {
      const vatIcon: Record<string, string> = { valid: "✅", format_ok: "☑️", invalid: "❌", unavailable: "⚠️", not_eu: "🌍" };
      return {
        title: `${approved ? "🟢" : "⏳"} ${company || name || username}`,
        subtitle: [username, country, vat ? `VAT ${vatIcon[vat] ?? ""}` : ""].filter(Boolean).join(" · "),
      };
    },
  },
});
