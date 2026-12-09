import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { quoteCart } from "@/lib/pricing";
import { isCountryCode } from "@/lib/countries";

export const dynamic = "force-dynamic";

// Τιμές του καλαθιού, μόνο για εγκεκριμένους πελάτες
export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const locale = body?.locale === "en" ? "en" : "el";
  const country = typeof body?.country === "string" && isCountryCode(body.country) ? body.country : null;

  const quote = await quoteCart(body?.lines, { locale, country, ownCourier: body?.ownCourier === true });
  return NextResponse.json(quote, { headers: { "Cache-Control": "no-store" } });
}
