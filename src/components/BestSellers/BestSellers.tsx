import { getTranslations } from "next-intl/server";
import styles from "./BestSellers.module.css";
import ShowcaseCard from "@/components/ShowcaseCard/ShowcaseCard";
import type { CardProduct } from "@/lib/catalog";

export default async function BestSellers({ products }: { products: CardProduct[] }) {
  if (!products.length) return null;
  const t = await getTranslations("Home");
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 className={styles.title}>{t("featuredTitle")}</h2>
          <div className={styles.underline}></div>
        </div>
        <div className={styles.grid}>
          {products.map((p) => (
            <ShowcaseCard key={p._id} product={p} styles={styles} withIcon showDescription />
          ))}
        </div>
      </div>
    </section>
  );
}
