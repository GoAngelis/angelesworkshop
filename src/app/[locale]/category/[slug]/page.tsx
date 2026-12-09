import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductCard from "@/components/ProductCard/ProductCard";
import { THEMES } from "@/components/ThemeGrid/ThemeGrid";
import { Link } from "@/i18n/navigation";
import styles from "./page.module.css";
import SortSelect from "./SortSelect";
import { getSession } from "@/lib/session";
import { productsByCategory, type CardProduct } from "@/lib/catalog";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ theme?: string; sort?: string }>;
};

const SORTS = ["az", "za", "priceAsc", "priceDesc"] as const;
type Sort = (typeof SORTS)[number];

function sortProducts(list: CardProduct[], sort: Sort, locale: string) {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const byName = (a: CardProduct, b: CardProduct) => collator.compare(a.title, b.title);
  // Προϊόντα χωρίς τιμή πάνε πάντα στο τέλος
  const price = (p: CardProduct, dir: 1 | -1) => (p.priceMin == null ? Infinity : dir * p.priceMin);
  const sorted = [...list];
  switch (sort) {
    case "za":
      return sorted.sort((a, b) => byName(b, a));
    case "priceAsc":
      return sorted.sort((a, b) => price(a, 1) - price(b, 1) || byName(a, b));
    case "priceDesc":
      return sorted.sort((a, b) => price(a, -1) - price(b, -1) || byName(a, b));
    default:
      return sorted.sort(byName);
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const data = await productsByCategory(slug, locale, false);
  return { title: data?.title };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("Category");
  const tt = await getTranslations("Themes");
  const session = await getSession();
  const data = await productsByCategory(slug, locale, !!session);

  if (!data) {
    return (
      <div className={styles.container}>
        <h1 className={styles.title}>{t("notFound")}</h1>
      </div>
    );
  }

  // Tabs θέματος: μόνο όταν τα προϊόντα της κατηγορίας έχουν τουλάχιστον 2 θέματα
  const counts = new Map<string, number>();
  for (const p of data.products) if (p.theme) counts.set(p.theme, (counts.get(p.theme) ?? 0) + 1);
  const themes = THEMES.map((th) => th.slug).filter((s) => counts.has(s));
  const showTabs = themes.length >= 2;
  const activeTheme = showTabs && sp.theme && counts.has(sp.theme) ? sp.theme : null;

  const sortOptions = SORTS.filter((s) => !!session || !s.startsWith("price"));
  const sort: Sort = (sortOptions as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as Sort) : "az";

  const visible = sortProducts(
    activeTheme ? data.products.filter((p) => p.theme === activeTheme) : data.products,
    sort,
    locale,
  );
  const tabHref = (theme: string | null) => ({
    pathname: `/category/${slug}`,
    query: { ...(theme ? { theme } : {}), ...(sort !== "az" ? { sort } : {}) },
  });

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>{data.title.toLocaleUpperCase(locale)}</h1>
        <div className={styles.underline}></div>
        <p className={styles.count}>{t("count", { count: visible.length })}</p>
      </header>

      {data.products.length > 1 && (
        <div className={styles.toolbar}>
          {showTabs && (
            <nav className={styles.tabs} aria-label={t("themeFilter")}>
              <Link href={tabHref(null)} scroll={false} className={`${styles.tab} ${!activeTheme ? styles.activeTab : ""}`}>
                {t("all")}
                <span className={styles.tabCount}>{data.products.length}</span>
              </Link>
              {themes.map((th) => (
                <Link
                  key={th}
                  href={tabHref(th)}
                  scroll={false}
                  className={`${styles.tab} ${activeTheme === th ? styles.activeTab : ""}`}
                >
                  {tt(th)}
                  <span className={styles.tabCount}>{counts.get(th)}</span>
                </Link>
              ))}
            </nav>
          )}
          <SortSelect
            value={sort}
            label={t("sortLabel")}
            className={styles.sortSelect}
            wrapperClassName={styles.sortWrapper}
            options={sortOptions.map((s) => ({ value: s, label: t(`sort_${s}`) }))}
          />
        </div>
      )}

      <div className={styles.productGrid}>
        {visible.length > 0 ? (
          visible.map((product) => <ProductCard key={product._id} product={product} />)
        ) : (
          <div className={styles.noProducts}>
            <p>{t("empty")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
