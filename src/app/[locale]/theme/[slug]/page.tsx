import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import styles from "./ThemePage.module.css";
import ShowcaseCard from "@/components/ShowcaseCard/ShowcaseCard";
import { isTheme } from "@/components/ThemeGrid/ThemeGrid";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/session";
import { productsByTheme } from "@/lib/catalog";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isTheme(slug)) return {};
  const t = await getTranslations({ locale, namespace: "Themes" });
  return { title: t(slug) };
}

export default async function ThemePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!isTheme(slug)) notFound();
  const t = await getTranslations("Themes");
  const tc = await getTranslations("Common");
  const session = await getSession();
  const products = await productsByTheme(slug, locale, !!session);

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t(slug)}</h1>
        <div className={styles.underline}></div>
      </header>

      {products.length > 0 ? (
        <div className={styles.grid}>
          {products.map((p) => (
            <ShowcaseCard key={p._id} product={p} styles={styles} />
          ))}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <p>{t("noProducts", { theme: t(slug) })}</p>
          <Link href="/" style={{ color: "#8c7851", fontWeight: 700 }}>
            {tc("backHome")}
          </Link>
        </div>
      )}
    </main>
  );
}
