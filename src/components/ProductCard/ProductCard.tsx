"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import styles from "./ProductCard.module.css";
import QuickView from "@/components/QuickView/QuickView";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
import { formatRange } from "@/lib/format";
import type { CardProduct } from "@/lib/catalog";

export default function ProductCard({ product }: { product: CardProduct }) {
  const t = useTranslations("Product");
  const tc = useTranslations("Common");
  const locale = useLocale();
  const { user } = useAuth();
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const price = formatRange(product.priceMin, product.priceMax, locale);
  const short = product.shortDesc ?? "";

  return (
    <>
      <div className={styles.card}>
        <div className={styles.imageWrapper}>
          <Link href={`/product/${product.slug}`}>
            <img src={product.imageUrl || "/logo.png"} alt={product.title} className={styles.image} loading="lazy" />
          </Link>
          {user && (
            <button
              className={styles.quickViewBtn}
              onClick={(e) => {
                e.preventDefault();
                setIsQuickViewOpen(true);
              }}
            >
              {t("quickView")}
            </button>
          )}
        </div>

        <div className={styles.content}>
          <Link href={`/product/${product.slug}`} className={styles.title}>
            {product.title}
          </Link>
          {short && <p className={styles.shortDescription}>{short.length > 80 ? `${short.substring(0, 80)}...` : short}</p>}

          <div className={styles.priceRange}>
            {user && price ? (
              price
            ) : (
              <span
                style={{ color: "#9b844f", fontSize: "0.8125rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}
              >
                {user ? t("unavailable") : tc("b2bOnly")}
              </span>
            )}
          </div>

          <div className={styles.stockInfo}>
            <span className={styles.dot}></span> {tc("inStock")}
          </div>
        </div>
      </div>

      {isQuickViewOpen && user && <QuickView slug={product.slug} onClose={() => setIsQuickViewOpen(false)} />}
    </>
  );
}
