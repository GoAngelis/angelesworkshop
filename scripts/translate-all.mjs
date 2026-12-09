// Μαζική μετάφραση στα αγγλικά με DeepL, για όσα προϊόντα/κατηγορίες δεν έχουν ακόμη αγγλικά.
//
//   npm run translate                → ΔΟΚΙΜΗ: δεν γράφει τίποτα στο Sanity, φτιάχνει το translations-preview.csv
//   npm run translate -- --apply     → γράφει τις μεταφράσεις στο Sanity (από το ίδιο αρχείο, χωρίς νέα χρέωση)
//   npm run translate -- --force     → μεταφράζει ξανά και όσα έχουν ήδη αγγλικά
import { createClient } from "@sanity/client";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { planTranslation, translateTexts } from "../src/lib/deepl.mjs";

const apply = process.argv.includes("--apply");
const force = process.argv.includes("--force");
const CACHE = "translations-cache.json";
const CSV = "translations-preview.csv";

for (const k of ["SANITY_API_WRITE_TOKEN", "DEEPL_API_KEY"]) {
  if (!process.env[k]) {
    console.error(`Λείπει το ${k} από το .env.local`);
    process.exit(1);
  }
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "wj3g4ei8",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2025-05-01",
  token: process.env.SANITY_API_WRITE_TOKEN,
  useCdn: false,
  perspective: "raw",
});

const glossary = (await client.fetch(`*[_id == "shopSettings"][0].translationGlossary`)) ?? [];
const glossaryHash = createHash("sha1").update(JSON.stringify(glossary)).digest("hex");

// Δημοσιευμένα έγγραφα και τα πρόχειρά τους (για να μη χαθεί η μετάφραση στο επόμενο Publish)
const docs = await client.fetch(
  `*[_type in ["product", "category"] && !(_id in path("versions.**"))]{
    _id, _type, name, nameEn, shortDescription, shortDescriptionEn, longDescription, longDescriptionEn,
    variants[]{_key, variantTitle, variantTitleEn}, title, titleEn
  }`,
);
const byBase = new Map();
for (const d of docs) {
  const base = d._id.replace(/^drafts\./, "");
  const entry = byBase.get(base) ?? { published: null, draft: null };
  if (d._id.startsWith("drafts.")) entry.draft = d;
  else entry.published = d;
  byBase.set(base, entry);
}

// Τι χρειάζεται μετάφραση (με βάση το πρόχειρο αν υπάρχει, αλλιώς το δημοσιευμένο)
const jobs = [];
for (const [base, { published, draft }] of byBase) {
  const doc = draft ?? published;
  const plan = planTranslation(doc, { onlyMissing: !force });
  if (plan.texts.length) jobs.push({ base, doc, plan, ids: [published?._id, draft?._id].filter(Boolean) });
}
const allTexts = [...new Set(jobs.flatMap((j) => j.plan.texts))];
console.log(`${jobs.length} έγγραφα, ${allTexts.length} μοναδικά κείμενα, ${allTexts.join("").length} χαρακτήρες.`);
if (!jobs.length) process.exit(0);

// Μεταφράσεις: από το αρχείο της δοκιμής αν υπάρχουν (ίδιο γλωσσάριο), αλλιώς από το DeepL
let cache = {};
if (existsSync(CACHE)) {
  const saved = JSON.parse(readFileSync(CACHE, "utf8"));
  if (saved.glossaryHash === glossaryHash) cache = saved.map;
}
const missing = allTexts.filter((t) => !(t in cache));
if (missing.length) {
  console.log(`Μετάφραση ${missing.length} κειμένων στο DeepL…`);
  const translated = await translateTexts(missing, { apiKey: process.env.DEEPL_API_KEY, glossary, base: process.env.DEEPL_API_URL });
  missing.forEach((t, i) => (cache[t] = translated[i]));
  writeFileSync(CACHE, JSON.stringify({ glossaryHash, map: cache }, null, 1));
}

// Αρχείο ελέγχου: ανοίγει στο Excel
const csvCell = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
const rows = [["Τύπος", "ID", "Ελληνικά", "English"]];
for (const j of jobs) for (const t of j.plan.texts) rows.push([j.doc._type, j.base, t, cache[t]]);
writeFileSync(CSV, "﻿" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n"));
console.log(`Οι μεταφράσεις γράφτηκαν στο ${CSV} για έλεγχο.`);

if (!apply) {
  console.log("ΔΟΚΙΜΗ: δεν άλλαξε τίποτα στο Sanity. Αν είναι εντάξει, τρέξτε:  npm run translate -- --apply");
  process.exit(0);
}

let done = 0;
for (let i = 0; i < jobs.length; i += 50) {
  const tx = client.transaction();
  for (const j of jobs.slice(i, i + 50)) {
    const set = j.plan.toPatch(j.plan.texts.map((t) => cache[t]));
    for (const id of j.ids) tx.patch(id, (p) => p.set(set));
  }
  await tx.commit({ autoGenerateArrayKeys: true });
  done += Math.min(50, jobs.length - i);
  console.log(`  ${done}/${jobs.length}`);
}
console.log("OK: οι αγγλικές μεταφράσεις αποθηκεύτηκαν στο Sanity.");
