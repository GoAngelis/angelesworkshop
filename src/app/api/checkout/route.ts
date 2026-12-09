import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { quoteCart } from "@/lib/pricing";
import { isCountryCode } from "@/lib/countries";
import { createPendingOrder } from "@/lib/orders";
import { assertWriteToken } from "@/sanity/lib/client";

export const dynamic = "force-dynamic";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Δημιουργεί την πληρωμή. Το ποσό το υπολογίζει ΜΟΝΟ ο server από τις τιμές του Sanity.
export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  assertWriteToken();

  const body = await request.json().catch(() => null);
  const locale = body?.locale === "en" ? "en" : "el";
  const a = body?.address ?? {};
  const address = {
    customerName: str(a.customerName),
    email: str(a.email, 120),
    phone: str(a.phone, 40),
    street: str(a.street),
    city: str(a.city, 100),
    zipCode: str(a.zipCode, 20),
    countryCode: str(a.countryCode, 2).toUpperCase(),
    notes: str(a.notes, 1000),
  };
  if (!address.customerName || !address.email || !address.phone || !address.street || !address.city || !address.zipCode) {
    return NextResponse.json({ error: "addressRequired" }, { status: 400 });
  }
  if (!isCountryCode(address.countryCode)) return NextResponse.json({ error: "country" }, { status: 400 });

  const ownCourier = body?.ownCourier === true;
  const quote = await quoteCart(body?.lines, { locale, country: address.countryCode, ownCourier });

  if (!quote.lines.length) return NextResponse.json({ error: "emptyCart" }, { status: 400 });
  if (quote.removed.length) return NextResponse.json({ error: "cartChanged", quote }, { status: 409 });
  if (!quote.meetsMinimum) return NextResponse.json({ error: "minOrder", quote }, { status: 400 });
  if (quote.total == null || quote.shipping?.cost == null) {
    return NextResponse.json({ error: "noShipping", quote }, { status: 400 });
  }

  try {
    const result = await createPendingOrder({ user, quote, address, ownCourier: ownCourier && quote.allowOwnCourier, locale });
    return NextResponse.json({ ...result, total: quote.total });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json({ error: "payment" }, { status: 500 });
  }
}
