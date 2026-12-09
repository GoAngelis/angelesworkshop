import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import styles from "./SearchPage.module.css";
import ProductCard from "@/components/ProductCard/ProductCard";
import SearchBox from "./SearchBox";
import { getSession } from "@/lib/session";
import { searchProducts } from "@/lib/catalog";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Search" });
  return { title: t("title"), robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const q = ((await searchParams).q ?? "").trim();
  const t = await getTranslations("Search");
  const session = await getSession();
  const products = q.length >= 2 ? await searchProducts(q, locale, !!session) : [];

  return (
    <div className={styles.container}>
      <div className={styles.searchHeader}>
        <h1 className={styles.title}>{t("title")}</h1>
        <SearchBox initial={q} className={styles.inputWrapper} inputClassName={styles.ajaxInput} placeholder={t("placeholder")} />
      </div>

      {products.length > 0 && (
        <div className={styles.grid}>
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}

      {q.length >= 2 && products.length === 0 && (
        <div className={styles.noResults}>
          <p>{t("noResults", { q })}</p>
          <span>{t("tryAgain")}</span>
        </div>
      )}
    </div>
  );
}
