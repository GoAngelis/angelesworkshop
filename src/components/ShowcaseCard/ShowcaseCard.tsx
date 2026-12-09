import { Eye } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatRange } from "@/lib/format";
import type { CardProduct } from "@/lib/catalog";

// Η κάρτα των «Προτεινόμενων» και των σελίδων θέματος. Τα styles έρχονται
// από το CSS module της κάθε σελίδας, ώστε η εμφάνιση να μένει ίδια.
export default async function ShowcaseCard({
  product,
  styles,
  withIcon,
  showDescription,
}: {
  product: CardProduct;
  styles: Record<string, string>;
  withIcon?: boolean;
  showDescription?: boolean;
}) {
  const locale = await getLocale();
  const t = await getTranslations("Themes");
  const tc = await getTranslations("Common");
  const th = await getTranslations("Home");
  const price = formatRange(product.priceMin, product.priceMax, locale);

  return (
    <div className={styles.card}>
      <Link href={`/product/${product.slug}`} className={styles.imageWrapper}>
        <img src={product.imageUrl || "/logo.png"} alt={product.title} className={styles.image} loading="lazy" />
      </Link>
      <div className={styles.info}>
        <h3 className={styles.productName}>{product.title}</h3>
        {showDescription && <p className={styles.shortDesc}>{product.shortDesc || th("defaultShortDesc")}</p>}
        <p className={styles.price}>
          {price ?? <span style={{ fontSize: "0.8125rem", color: "#9b844f", fontWeight: 600, textTransform: "uppercase" }}>{tc("b2bOnly")}</span>}
        </p>
        <Link href={`/product/${product.slug}`} className={styles.moreBtn}>
          {withIcon && <Eye size={18} />}
          {t("more")}
        </Link>
      </div>
    </div>
  );
}
