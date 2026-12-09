// Όλες οι χώρες (ISO 3166-1 alpha-2). Τα ονόματα βγαίνουν αυτόματα στη γλώσσα
// του επισκέπτη μέσω Intl.DisplayNames, οπότε δεν χρειάζεται μετάφραση.
const ALL_CODES =
  "AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FO FR GA GB GD GE GH GI GL GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PR PS PT PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW".split(
    " ",
  );

// Χώρες της ΕΕ και ο κωδικός τους στο VIES (η Ελλάδα είναι «EL» στο VIES)
export const EU_VIES_CODES: Record<string, string> = {
  AT: "AT", BE: "BE", BG: "BG", CY: "CY", CZ: "CZ", DE: "DE", DK: "DK", EE: "EE",
  ES: "ES", FI: "FI", FR: "FR", GR: "EL", HR: "HR", HU: "HU", IE: "IE", IT: "IT",
  LT: "LT", LU: "LU", LV: "LV", MT: "MT", NL: "NL", PL: "PL", PT: "PT", RO: "RO",
  SE: "SE", SI: "SI", SK: "SK",
  // Βόρεια Ιρλανδία: ελέγχεται στο VIES με πρόθεμα XI
  XI: "XI",
};

export const isEuCountry = (code: string) => code in EU_VIES_CODES && code !== "XI";

export function isCountryCode(code: unknown): code is string {
  return typeof code === "string" && ALL_CODES.includes(code);
}

export function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

// Λίστα για τα dropdown: πρώτα η Ελλάδα και η Κύπρος, μετά αλφαβητικά
export function countryOptions(locale: string) {
  const collator = new Intl.Collator(locale);
  const pinned = ["GR", "CY"];
  const rest = ALL_CODES.filter((c) => !pinned.includes(c))
    .map((code) => ({ code, name: countryName(code, locale) }))
    .sort((a, b) => collator.compare(a.name, b.name));
  return [...pinned.map((code) => ({ code, name: countryName(code, locale) })), ...rest];
}

// Μετατροπή του παλιού πεδίου «country» (π.χ. «Ελλάδα») σε κωδικό
export function legacyCountryToCode(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  if (isCountryCode(v.toUpperCase())) return v.toUpperCase();
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  for (const locale of ["el", "en"]) {
    const found = ALL_CODES.find((c) => norm(countryName(c, locale)) === norm(v));
    if (found) return found;
  }
  return null;
}
