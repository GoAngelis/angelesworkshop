import { NextResponse } from "next/server";
import { isCountryCode } from "@/lib/countries";
import { verifyVat } from "@/lib/vat";
import { rateLimit } from "@/lib/rate-limit";

// Ζωντανός έλεγχος ΑΦΜ/VAT στη φόρμα εγγραφής, πριν την υποβολή
export async function POST(request: Request) {
  if (!rateLimit(request, "vat", 20, 10 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const country = typeof body?.country === "string" ? body.country.toUpperCase() : "";
  const vat = typeof body?.vat === "string" ? body.vat.slice(0, 40) : "";
  if (!isCountryCode(country)) return NextResponse.json({ error: "country" }, { status: 400 });

  const result = await verifyVat(vat, country);
  return NextResponse.json({ status: result.status, name: result.name ?? null, errorKey: result.errorKey ?? null });
}
