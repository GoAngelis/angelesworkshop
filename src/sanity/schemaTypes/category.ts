import { defineField, defineType } from "sanity";
import { slugify } from "../lib/slugify";

export const category = defineType({
  name: "category",
  title: "Κατηγορίες",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Τίτλος Κατηγορίας",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEn",
      title: "Title (English)",
      description: "Αν μείνει κενό, το αγγλικό site δείχνει τον ελληνικό τίτλο.",
      type: "string",
    }),
    defineField({
      name: "translationRequestedAt",
      title: "Αίτημα μετάφρασης",
      type: "datetime",
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      options: { source: "title", slugify, maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "order",
      title: "Σειρά Εμφάνισης",
      description: "Μικρότερος αριθμός = πιο ψηλά στο μενού",
      type: "number",
    }),
    defineField({
      name: "parent",
      title: "Γονική Κατηγορία",
      type: "reference",
      to: [{ type: "category" }],
      description: "Επιλέξτε αν αυτή η κατηγορία ανήκει σε μια άλλη",
      validation: (rule) =>
        rule.custom((parent, context) => {
          const ref = (parent as { _ref?: string } | undefined)?._ref;
          const id = context.document?._id?.replace(/^drafts\./, "");
          return ref && ref === id ? "Μια κατηγορία δεν μπορεί να είναι γονική του εαυτού της" : true;
        }),
    }),
  ],
  orderings: [{ title: "Σειρά", name: "orderAsc", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "title", parent: "parent.title", en: "titleEn" },
    prepare: ({ title, parent, en }) => ({
      title,
      subtitle: [parent ? `μέσα σε: ${parent}` : "κύρια κατηγορία", en ? `EN: ${en}` : ""].filter(Boolean).join(" · "),
    }),
  },
});
