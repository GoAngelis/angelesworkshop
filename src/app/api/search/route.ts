import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { searchProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

// Προτάσεις αναζήτησης για το πεδίο στο header (5 αποτελέσματα)
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q") ?? "";
  const locale = url.searchParams.get("locale") === "en" ? "en" : "el";
  const user = await getSession();
  const results = await searchProducts(q, locale, !!user, 5);
  return NextResponse.json(results, { headers: { "Cache-Control": "no-store" } });
}
