import { NextResponse } from "next/server";
import { sanity } from "@/sanity/lib/client";
import { planTranslation, translateTexts } from "@/lib/deepl.mjs";
import { rateLimit } from "@/lib/rate-limit";

// Καλείται από το κουμπί «Μετάφραση στα αγγλικά» του Studio
export async function POST(request: Request) {
  if (!rateLimit(request, "translate", 60, 10 * 60_000)) {
    return NextResponse.json({ error: "Πολλά αιτήματα, δοκιμάστε σε λίγο" }, { status: 429 });
  }
  const apiKey = process.env.DEEPL_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Λείπει το DEEPL_API_KEY από τις ρυθμίσεις του site" }, { status: 500 });

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.replace(/^drafts\./, "") : "";
  if (!/^[\w.-]+$/.test(id)) return NextResponse.json({ error: "id" }, { status: 400 });

  const raw = sanity.withConfig({ perspective: "raw" });
  const draftId = `drafts.${id}`;
  const draft = await raw.fetch<Record<string, unknown> & { _type: string; translationRequestedAt?: string } | null>(
    `*[_id == $id][0]`,
    { id: draftId },
  );

  // Μόνο αν το Studio έγραψε αίτημα τα τελευταία 2 λεπτά
  const requested = draft?.translationRequestedAt ? Date.parse(draft.translationRequestedAt) : 0;
  if (!draft || !["product", "category"].includes(draft._type) || Date.now() - requested > 2 * 60_000) {
    return NextResponse.json({ error: "Το αίτημα έληξε. Πατήστε ξανά το κουμπί." }, { status: 403 });
  }

  const glossary = await sanity.fetch<{ el: string; en: string }[] | null>(`*[_id == "shopSettings"][0].translationGlossary`);
  const plan = planTranslation(draft);
  try {
    const translated = await translateTexts(plan.texts, { apiKey, glossary: glossary ?? [], base: process.env.DEEPL_API_URL });
    await raw.patch(draftId).set(plan.toPatch(translated)).unset(["translationRequestedAt"]).commit();
    return NextResponse.json({ ok: true, count: plan.texts.length });
  } catch (err) {
    console.error("Translate error:", err);
    await raw.patch(draftId).unset(["translationRequestedAt"]).commit().catch(() => {});
    const status = (err as { status?: number }).status;
    const msg =
      status === 403 ? "Λάθος DEEPL_API_KEY" : status === 456 ? "Εξαντλήθηκε το μηνιαίο όριο χαρακτήρων του DeepL" : "Σφάλμα DeepL";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
