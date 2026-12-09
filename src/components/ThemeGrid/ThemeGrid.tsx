import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import styles from "./ThemeGrid.module.css";

export const THEMES = [
  { slug: "christos", image: "/themegrid1.webp" },
  { slug: "panagia", image: "/themegrid2.webp" },
  { slug: "agioi", image: "/themegrid3.webp" },
  { slug: "parastaseis", image: "/themegrid4.webp" },
] as const;

export type ThemeSlug = (typeof THEMES)[number]["slug"];
export const isTheme = (s: string): s is ThemeSlug => THEMES.some((t) => t.slug === s);

export default async function ThemeGrid() {
  const t = await getTranslations("Themes");
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.grid}>
          {THEMES.map((theme) => (
            <Link
              key={theme.slug}
              href={`/theme/${theme.slug}`}
              className={styles.themeCard}
              style={{
                backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url(${theme.image})`,
              }}
            >
              <div className={styles.overlay}>
                <h3 className={styles.themeTitle}>{t(theme.slug)}</h3>
                <span className={styles.viewMore}>{t("discover")}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
