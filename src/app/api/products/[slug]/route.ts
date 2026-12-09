import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { productBySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

// Στοιχεία προϊόντος για τη «Γρήγορη ματιά» (μόνο για εγκεκριμένους πελάτες)
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { slug } = await params;
  const locale = new URL(request.url).searchParams.get("locale") === "en" ? "en" : "el";
  const product = await productBySlug(slug, locale, true);
  if (!product) return NextResponse.json({ error: "notFound" }, { status: 404 });
  return NextResponse.json(product, { headers: { "Cache-Control": "no-store" } });
}
