import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/password";
import { assertWriteToken, sanity } from "@/sanity/lib/client";
import { countryName, isCountryCode, isEuCountry } from "@/lib/countries";
import { verifyVat } from "@/lib/vat";
import { getShopSettings } from "@/lib/shop";
import { button, emailLayout, notifyShop, rowsTable, siteUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const VAT_LABEL: Record<string, string> = {
  valid: "✅ Έγκυρο στο VIES",
  format_ok: "☑️ Σωστή μορφή / ψηφίο ελέγχου (δεν είναι εγγεγραμμένο στο VIES)",
  unavailable: "⚠️ Το VIES δεν απάντησε – ελέγξτε χειροκίνητα",
  not_eu: "🌍 Χώρα εκτός ΕΕ – ελέγξτε χειροκίνητα",
};

export async function POST(request: Request) {
  if (!rateLimit(request, "signup", 10, 60 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }
  assertWriteToken();

  const body = await request.json().catch(() => null);
  const username = str(body?.username, 60);
  const password = typeof body?.password === "string" ? body.password : "";
  const fullName = str(body?.fullName);
  const companyName = str(body?.companyName);
  const email = str(body?.email, 120).toLowerCase();
  const phone = str(body?.phone, 40);
  const countryCode = str(body?.country, 2).toUpperCase();
  const vatRaw = str(body?.afm, 40);
  const locale = body?.locale === "en" ? "en" : "el";

  // ---- Έλεγχοι πεδίων ----
  if (!username || !password || !fullName || !companyName || !email || !phone || !vatRaw || !countryCode) {
    return NextResponse.json({ error: "required" }, { status: 400 });
  }
  if (!/^[\w.@-]{3,60}$/.test(username)) return NextResponse.json({ error: "usernameFormat" }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "emailFormat" }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "passwordShort" }, { status: 400 });
  if (!isCountryCode(countryCode)) return NextResponse.json({ error: "country" }, { status: 400 });

  // ---- Έλεγχος ΑΦΜ / VAT ----
  const settings = await getShopSettings();
  const vat = await verifyVat(vatRaw, countryCode);
  if (vat.status === "invalid") {
    // Για χώρες ΕΕ, ο κανόνας «υποχρεωτικό VIES» ορίζεται στις Ρυθμίσεις καταστήματος
    const viesRejection = vat.errorKey === "vatInvalid";
    if (!viesRejection || (isEuCountry(countryCode) && settings.requireViesForEu)) {
      return NextResponse.json({ error: vat.errorKey ?? "vatFormat" }, { status: 400 });
    }
  }

  // ---- Μοναδικότητα ----
  const existing = await sanity.fetch<number>(
    `count(*[_type == "user" && (lower(username) == lower($username) || lower(email) == lower($email) || (afm == $afm && countryCode == $country))])`,
    { username, email, afm: vat.number, country: countryCode },
  );
  if (existing > 0) return NextResponse.json({ error: "exists" }, { status: 409 });

  const created = await sanity.create({
    _type: "user",
    username,
    fullName,
    companyName,
    email,
    phone,
    afm: vat.number,
    countryCode,
    country: countryName(countryCode, "el"),
    locale,
    password: await hashPassword(password),
    isApproved: false,
    vatCheck: {
      status: vat.status,
      name: vat.name ?? "",
      address: vat.address ?? "",
      checkedAt: new Date().toISOString(),
    },
  });

  await notifyShop(
    `⚠️ Νέα Αίτηση Εγγραφής B2B – ${companyName} (${countryCode})`,
    emailLayout(
      "Νέα αίτηση εγγραφής B2B",
      `<p>Ένας νέος συνεργάτης υπέβαλε αίτηση χονδρικής:</p>` +
        rowsTable([
          ["Επωνυμία", companyName],
          ["Ονοματεπώνυμο", fullName],
          ["Username", username],
          ["Email", email],
          ["Τηλέφωνο", phone],
          ["Χώρα", `${countryName(countryCode, "el")} (${countryCode})`],
          ["ΑΦΜ / VAT", vat.number],
          ["Έλεγχος VAT", VAT_LABEL[vat.status] ?? vat.status],
          ["Επωνυμία κατά VIES", vat.name],
          ["Διεύθυνση κατά VIES", vat.address],
          ["Γλώσσα", locale === "en" ? "English" : "Ελληνικά"],
        ]) +
        button(`${siteUrl()}/studio/structure/user;${created._id}`, "ΕΓΚΡΙΣΗ ΣΤΟ STUDIO"),
    ),
  );

  return NextResponse.json({ ok: true, vatStatus: vat.status }, { status: 201 });
}
