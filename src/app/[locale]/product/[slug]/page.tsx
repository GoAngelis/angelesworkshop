import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import ProductPage from "@/components/ProductPage/ProductPage";
import { getSession } from "@/lib/session";
import { productBySlug } from "@/lib/catalog";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await productBySlug(slug, locale, false);
  if (!p) return {};
  return {
    title: p.title,
    description: p.shortDesc ?? undefined,
    openGraph: { title: p.title, images: p.imageUrl ? [p.imageUrl] : [] },
  };
}

export default async function Page({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const session = await getSession();
  const product = await productBySlug(decodeURIComponent(slug), locale, !!session);
  if (!product) notFound();
  return <ProductPage product={product} />;
}
