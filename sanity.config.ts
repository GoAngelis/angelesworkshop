"use client";

import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { media } from "sanity-plugin-media";
import { schema } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { DuplicateProductAction } from "./src/sanity/actions/duplicateProduct";
import { TranslateAction } from "./src/sanity/actions/translate";
import { withApprovalEmail } from "./src/sanity/actions/approvalEmail";
import { SHOP_SETTINGS_ID } from "./src/sanity/schemaTypes/shopSettings";

const singletonTypes = new Set(["shopSettings"]);

export default defineConfig({
  name: "default",
  title: "Angeles Workshop B2B",
  projectId,
  dataset,
  basePath: "/studio",
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion }), media()],
  schema: {
    types: schema.types,
    // Οι ρυθμίσεις υπάρχουν μία φορά: δεν εμφανίζονται στο «+ Νέο έγγραφο»
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    actions: (prev, context) => {
      if (singletonTypes.has(context.schemaType)) {
        return prev.filter(({ action }) => action && ["publish", "discardChanges", "restore"].includes(action));
      }
      if (context.schemaType === "product") return [...prev, TranslateAction, DuplicateProductAction];
      if (context.schemaType === "category") return [...prev, TranslateAction];
      if (context.schemaType === "user") return prev.map((a) => (a.action === "publish" ? withApprovalEmail(a) : a));
      return prev;
    },
  },
});

export { SHOP_SETTINGS_ID };
