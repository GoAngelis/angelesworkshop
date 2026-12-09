// Μετάφραση ελληνικά → αγγλικά με το DeepL.
// Απλή JavaScript, ώστε να τη χρησιμοποιούν και το site και το script μαζικής μετάφρασης.

const TARGET = "EN-US";
const CONTEXT =
  "Product catalogue of a traditional Byzantine Orthodox iconography workshop: icons of saints, Christ and the Virgin Mary, gold-foil and silkscreen prints, crosses, magnets, keychains.";
const GREEK = /[Ͱ-Ͽἀ-῿]/;

export const hasGreek = (text) => typeof text === "string" && GREEK.test(text);

function baseUrl(apiKey) {
  return apiKey.trim().endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";
}

async function call(apiKey, path, init = {}, base) {
  const res = await fetch(`${base ?? baseUrl(apiKey)}${path}`, {
    ...init,
    headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const err = new Error(`DeepL ${res.status}: ${detail.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

// Το γλωσσάριο ταιριάζει ακριβείς λέξεις: προσθέτουμε αυτόματα και την κεφαλαία μορφή,
// γιατί τα ονόματα των προϊόντων είναι γραμμένα με κεφαλαία.
export function glossaryEntries(pairs) {
  const map = new Map();
  for (const p of pairs ?? []) {
    const el = (p?.el ?? "").replace(/\t|\n/g, " ").trim();
    const en = (p?.en ?? "").replace(/\t|\n/g, " ").trim();
    if (!el || !en) continue;
    if (!map.has(el)) map.set(el, en);
    const upper = el.toLocaleUpperCase("el");
    if (!map.has(upper)) map.set(upper, en.toLocaleUpperCase("en"));
  }
  return [...map.entries()];
}

/**
 * Μεταφράζει πολλά κείμενα μαζί. Τα κενά ή μη ελληνικά μένουν ως έχουν.
 * @param {string[]} texts
 * @param {{ apiKey: string, glossary?: {el: string, en: string}[], base?: string }} opts
 * @returns {Promise<string[]>}
 */
export async function translateTexts(texts, { apiKey, glossary, base }) {
  if (!apiKey) throw new Error("Λείπει το DEEPL_API_KEY από το .env.local");
  const out = [...texts];
  const todo = texts.map((t, i) => (hasGreek(t) ? i : -1)).filter((i) => i >= 0);
  if (!todo.length) return out;

  let glossaryId = null;
  const entries = glossaryEntries(glossary);
  if (entries.length) {
    const g = await call(
      apiKey,
      "/v2/glossaries",
      {
        method: "POST",
        body: JSON.stringify({
          name: `angelesworkshop-${Date.now()}`,
          source_lang: "el",
          target_lang: "en",
          entries: entries.map(([el, en]) => `${el}\t${en}`).join("\n"),
          entries_format: "tsv",
        }),
      },
      base,
    );
    glossaryId = g.glossary_id;
  }

  try {
    // Το DeepL δέχεται έως 50 κείμενα ανά αίτημα
    for (let i = 0; i < todo.length; i += 50) {
      const batch = todo.slice(i, i + 50);
      const data = await call(
        apiKey,
        "/v2/translate",
        {
          method: "POST",
          body: JSON.stringify({
            text: batch.map((idx) => texts[idx]),
            source_lang: "EL",
            target_lang: TARGET,
            context: CONTEXT,
            preserve_formatting: true,
            ...(glossaryId ? { glossary_id: glossaryId } : {}),
          }),
        },
        base,
      );
      data.translations.forEach((t, j) => (out[batch[j]] = t.text));
    }
  } finally {
    if (glossaryId) await call(apiKey, `/v2/glossaries/${glossaryId}`, { method: "DELETE" }, base).catch(() => {});
  }
  return out;
}

/**
 * Τι μεταφράζεται σε κάθε τύπο εγγράφου. Επιστρέφει τα κείμενα και μια συνάρτηση
 * που φτιάχνει το patch για το Sanity από τις μεταφράσεις.
 * @param {Record<string, any>} doc
 * @param {{ onlyMissing?: boolean }} [opts]
 */
export function planTranslation(doc, { onlyMissing = false } = {}) {
  const texts = [];
  const setters = [];
  const add = (text, apply) => {
    if (!hasGreek(text)) return;
    texts.push(text);
    setters.push(apply);
  };

  if (doc._type === "category") {
    if (!(onlyMissing && doc.titleEn)) add(doc.title, (t, set) => (set.titleEn = t));
  }

  if (doc._type === "product") {
    if (!(onlyMissing && doc.nameEn)) add(doc.name, (t, set) => (set.nameEn = t));
    if (!(onlyMissing && doc.shortDescriptionEn)) add(doc.shortDescription, (t, set) => (set.shortDescriptionEn = t));

    // Κύρια περιγραφή: μεταφράζουμε κάθε κομμάτι κειμένου κρατώντας τη μορφοποίηση
    if (!(onlyMissing && doc.longDescriptionEn?.length) && Array.isArray(doc.longDescription) && doc.longDescription.length) {
      const copy = JSON.parse(JSON.stringify(doc.longDescription));
      for (const block of copy) {
        for (const child of block.children ?? []) {
          add(child.text, (t, set) => {
            child.text = t;
            set.longDescriptionEn = copy;
          });
        }
      }
    }

    // Παραλλαγές: μόνο όσες έχουν ελληνικές λέξεις (όχι π.χ. «20x28»)
    for (const v of doc.variants ?? []) {
      if (onlyMissing && v.variantTitleEn) continue;
      add(v.variantTitle, (t, set) => (set[`variants[_key=="${v._key}"].variantTitleEn`] = t));
    }
  }

  return {
    texts,
    /** @param {string[]} translated */
    toPatch(translated) {
      const set = {};
      translated.forEach((t, i) => setters[i](t, set));
      return set;
    },
  };
}
