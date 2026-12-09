// Αναζήτηση που αγνοεί τόνους, κεφαλαία και τρόπο γραφής (ελληνικά, greeklish, αγγλικά).
// Κάθε κείμενο μετατρέπεται σε μια κοινή «φωνητική» μορφή, π.χ.
//   «Χριστός», «xristos», «xrhstos», «christos», «hristos», «Christ» → «xristos» / «xrist»
// Είναι σκόπιμα «χαλαρή»: με λίγες εκατοντάδες προϊόντα, καλύτερα ένα παραπάνω αποτέλεσμα παρά κανένα.

const GREEK: Record<string, string> = {
  α: "a", β: "v", γ: "g", δ: "d", ε: "e", ζ: "z", η: "i", θ: "t", ι: "i", κ: "k", λ: "l", μ: "m",
  ν: "n", ξ: "x", ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", φ: "f", χ: "x", ψ: "ps", ω: "o",
};

/** Η «φωνητική» μορφή ενός κειμένου. Το `h` είναι η απόδοση του λατινικού h (η ή χ). */
function canonicalWith(input: string, h: "i" | "x", u: "u" | "i"): string {
  let s = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // τόνοι, διαλυτικά
    .replace(/[Ͱ-Ͽ]/g, (c) => GREEK[c] ?? c);

  s = s
    // Ελληνικοί δίφθογγοι (μετά τη μεταγραφή) και η αντίστοιχη γραφή τους σε greeklish
    .replace(/o[uy]/g, "U")
    .replace(/a[yuf](?=[^aeiouy]|$)|a[yu]/g, "av")
    .replace(/e[yuf](?=[^aeiouy]|$)|e[yu]/g, "ev")
    .replace(/vf/g, "v") // «ευφ» = «ef»
    .replace(/ai/g, "e")
    .replace(/[eo]i|yi/g, "i")
    // Σύμφωνα με διπλή γραφή
    .replace(/th/g, "t") // θ: ταυτίζεται με το t (eleftherios = elefterios)
    .replace(/ch|kh|ks/g, "x")
    .replace(/ph/g, "f")
    .replace(/ps/g, "P")
    .replace(/mp/g, "b")
    .replace(/b/g, "v")
    .replace(/c/g, "k")
    .replace(/w/g, "o")
    .replace(/h/g, h)
    .replace(/y/g, "i")
    .replace(/u/g, u)
    .replace(/U/g, "u")
    .replace(/P/g, "ps")
    // Διπλά γράμματα (λλ, ππ…) → ένα
    .replace(/([a-z0-9])\1+/g, "$1")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s;
}

/** Η μορφή που αποθηκεύεται για τα προϊόντα */
export const canonical = (text: string) => canonicalWith(text, "i", "u");

/** Οι πιθανές μορφές μιας λέξης της αναζήτησης (το h μπορεί να είναι η ή χ, το u ου ή υ) */
export function queryForms(word: string): string[] {
  const forms = new Set<string>();
  for (const h of ["i", "x"] as const) for (const u of ["u", "i"] as const) forms.add(canonicalWith(word, h, u));
  return [...forms].filter(Boolean);
}

export interface SearchDoc {
  id: string;
  /** Όνομα (ελληνικό + αγγλικό): μετράει περισσότερο */
  name: string;
  /** Όλα τα υπόλοιπα: περιγραφές, λέξεις-κλειδιά, κατηγορίες, θέμα */
  other: string;
  /** Κωδικοί SKU, για ακριβή αναζήτηση κωδικών */
  skus: string[];
}

export interface IndexedDoc {
  id: string;
  name: string;
  all: string;
  skus: string[];
}

export function indexDoc(d: SearchDoc): IndexedDoc {
  const name = canonical(d.name);
  return {
    id: d.id,
    name: ` ${name} `,
    all: ` ${name} ${canonical(d.other)} `,
    skus: d.skus.map((s) => s.toLowerCase().replace(/[\s-]/g, "")),
  };
}

/** Επιστρέφει τα ids με σειρά σχετικότητας */
export function search(index: IndexedDoc[], query: string, limit = 60): string[] {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const sku = q.toLowerCase().replace(/[\s-]/g, "");
  const words = q.split(/\s+/).filter(Boolean).map(queryForms).filter((f) => f.length);
  if (!words.length) return [];

  const scored: { id: string; score: number }[] = [];
  for (const d of index) {
    let score = 0;
    if (sku.length >= 3 && d.skus.some((s) => s.startsWith(sku))) score += 100;

    let allWords = true;
    for (const forms of words) {
      let best = 0;
      for (const f of forms) {
        if (d.name.includes(` ${f}`)) best = Math.max(best, 10); // αρχή λέξης στο όνομα
        else if (d.name.includes(f)) best = Math.max(best, 6);
        else if (d.all.includes(` ${f}`)) best = Math.max(best, 3);
        else if (f.length >= 3 && d.all.includes(f)) best = Math.max(best, 1);
      }
      if (!best) {
        allWords = false;
        break;
      }
      score += best;
    }
    if (allWords || score >= 100) scored.push({ id: d.id, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.id);
}
