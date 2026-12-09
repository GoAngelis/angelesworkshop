import { EU_VIES_CODES, isEuCountry } from "./countries";

export type VatStatus = "valid" | "format_ok" | "invalid" | "unavailable" | "not_eu";

export interface VatResult {
  status: VatStatus;
  /** Ο αριθμός χωρίς κενά/τελείες/πρόθεμα χώρας */
  number: string;
  /** Επωνυμία και διεύθυνση από το VIES, αν τις επέστρεψε */
  name?: string;
  address?: string;
  /** Μήνυμα σφάλματος για τη φόρμα (κλειδί μετάφρασης) */
  errorKey?: "vatFormat" | "vatChecksum" | "vatInvalid" | "vatRequired";
}

// Αφαιρεί κενά, τελείες, παύλες και το πρόθεμα χώρας (π.χ. «EL 123.456.789» → «123456789»)
export function normalizeVat(raw: string, countryCode: string): string {
  let v = raw.toUpperCase().replace(/[\s.\-/]/g, "");
  const prefixes = [countryCode, EU_VIES_CODES[countryCode]].filter(Boolean);
  for (const p of prefixes) {
    if (v.startsWith(p)) {
      v = v.slice(p.length);
      break;
    }
  }
  return v;
}

// Μορφή αριθμού VAT ανά χώρα της ΕΕ (χωρίς το πρόθεμα χώρας)
const EU_FORMATS: Record<string, RegExp> = {
  AT: /^U\d{8}$/,
  BE: /^[01]\d{9}$/,
  BG: /^\d{9,10}$/,
  CY: /^\d{8}[A-Z]$/,
  CZ: /^\d{8,10}$/,
  DE: /^\d{9}$/,
  DK: /^\d{8}$/,
  EE: /^\d{9}$/,
  ES: /^[A-Z0-9]\d{7}[A-Z0-9]$/,
  FI: /^\d{8}$/,
  FR: /^[A-Z0-9]{2}\d{9}$/,
  GR: /^\d{9}$/,
  HR: /^\d{11}$/,
  HU: /^\d{8}$/,
  IE: /^\d{7}[A-W][A-I]?$|^\d[A-Z+*]\d{5}[A-W]$/,
  IT: /^\d{11}$/,
  LT: /^(\d{9}|\d{12})$/,
  LU: /^\d{8}$/,
  LV: /^\d{11}$/,
  MT: /^\d{8}$/,
  NL: /^\d{9}B\d{2}$/,
  PL: /^\d{10}$/,
  PT: /^\d{9}$/,
  RO: /^\d{2,10}$/,
  SE: /^\d{12}$/,
  SI: /^\d{8}$/,
  SK: /^\d{10}$/,
};

// Έλεγχος ψηφίου ελέγχου του ελληνικού ΑΦΜ
export function isValidGreekAfm(afm: string): boolean {
  if (!/^\d{9}$/.test(afm) || afm === "000000000") return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += Number(afm[i]) * 2 ** (8 - i);
  return (sum % 11) % 10 === Number(afm[8]);
}

// Έλεγχος μορφής (χωρίς σύνδεση στο internet)
export function checkVatFormat(raw: string, countryCode: string): VatResult {
  const number = normalizeVat(raw, countryCode);
  if (!number) return { status: "invalid", number, errorKey: "vatRequired" };

  if (countryCode === "GR") {
    if (!/^\d{9}$/.test(number)) return { status: "invalid", number, errorKey: "vatFormat" };
    if (!isValidGreekAfm(number)) return { status: "invalid", number, errorKey: "vatChecksum" };
    return { status: "format_ok", number };
  }
  if (isEuCountry(countryCode)) {
    const re = EU_FORMATS[countryCode];
    if (re && !re.test(number)) return { status: "invalid", number, errorKey: "vatFormat" };
    return { status: "format_ok", number };
  }
  // Εκτός ΕΕ δεν υπάρχει κοινό δημόσιο μητρώο: ελέγχουμε μόνο ότι μοιάζει με αριθμό μητρώου
  if (!/^[A-Z0-9]{4,20}$/.test(number)) return { status: "invalid", number, errorKey: "vatFormat" };
  return { status: "not_eu", number };
}

const VIES_URL = "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number";

interface ViesResponse {
  valid?: boolean;
  name?: string;
  address?: string;
  userError?: string;
  errorWrappers?: { error?: string }[];
}

// Ερώτημα στο VIES της Ευρωπαϊκής Επιτροπής
async function queryVies(countryCode: string, number: string): Promise<Pick<VatResult, "status" | "name" | "address">> {
  try {
    const res = await fetch(VIES_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ countryCode: EU_VIES_CODES[countryCode], vatNumber: number }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as ViesResponse;
    const serviceError = data.errorWrappers?.[0]?.error || (data.userError && data.userError !== "VALID" && data.userError !== "INVALID" ? data.userError : null);
    if (!res.ok || serviceError) return { status: "unavailable" };

    const clean = (s?: string) => (s && s.trim() !== "---" ? s.trim().replace(/\s*\n\s*/g, ", ") : undefined);
    return data.valid
      ? { status: "valid", name: clean(data.name), address: clean(data.address) }
      : { status: "invalid" };
  } catch {
    return { status: "unavailable" };
  }
}

// Πλήρης έλεγχος: μορφή + VIES για χώρες της ΕΕ
export async function verifyVat(raw: string, countryCode: string): Promise<VatResult> {
  const format = checkVatFormat(raw, countryCode);
  if (format.status !== "format_ok") return format;

  const vies = await queryVies(countryCode, format.number);
  if (vies.status === "invalid") {
    // Πολλές ελληνικές επιχειρήσεις δεν είναι εγγεγραμμένες στο VIES (δεν κάνουν
    // ενδοκοινοτικές συναλλαγές). Αφού το ψηφίο ελέγχου είναι σωστό, δεν τις απορρίπτουμε.
    if (countryCode === "GR") return { status: "format_ok", number: format.number };
    return { status: "invalid", number: format.number, errorKey: "vatInvalid" };
  }
  return { ...vies, number: format.number };
}
