"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { X, Minus, Plus, ShoppingCart, Loader2 } from "lucide-react";
import styles from "./QuickView.module.css";
import { useCart } from "@/context/CartContext";
import { formatPrice, formatRange } from "@/lib/format";
import type { FullProduct } from "@/lib/catalog";

export default function QuickView({ slug, onClose }: { slug: string; onClose: () => void }) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<FullProduct | null>(null);
  const [variantKey, setVariantKey] = useState<string>("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let alive = true;
    fetch(`/api/products/${encodeURIComponent(slug)}?locale=${locale}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => alive && setProduct(p))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug, locale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const variants = product?.variants ?? [];
  const selected = variants.find((v) => v.key === variantKey) ?? null;
  const priceText = selected
    ? formatPrice(selected.price, locale)
    : (formatRange(product?.priceMin ?? null, product?.priceMax ?? null, locale) ?? t("unavailable"));
  const canAdd = !!product && (variants.length ? !!selected?.price : !!product.price);

  const handleAddToCart = () => {
    if (!product || !canAdd) return;
    addToCart({
      productId: product._id,
      variantKey: selected?.key ?? null,
      quantity,
      title: product.title,
      variantTitle: selected?.title ?? null,
      imageUrl: product.imageUrl,
      slug: product.slug,
    });
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          <X size={24} />
        </button>

        {!product ? (
          <div style={{ padding: 60, display: "flex", justifyContent: "center" }}>
            <Loader2 size={28} className={styles.spinner} />
          </div>
        ) : (
          <div className={styles.grid}>
            <div className={styles.imageSide}>
              <img src={selected?.imageUrl || product.imageUrl || "/logo.png"} alt={product.title} className={styles.mainImg} />
            </div>

            <div className={styles.infoSide}>
              <header>
                <h2 className={styles.title}>{product.title}</h2>
                <div className={styles.price}>{priceText}</div>
              </header>

              {product.shortDesc && <p className={styles.description}>{product.shortDesc}</p>}

              {variants.length > 0 && (
                <div className={styles.variantsSection}>
                  <label className={styles.label}>{t("variantLabel")}</label>
                  <select className={styles.selectInput} value={variantKey} onChange={(e) => setVariantKey(e.target.value)}>
                    <option value="" disabled>
                      {t("selectVariant")}
                    </option>
                    {variants.map((v) => (
                      <option key={v.key} value={v.key} disabled={!v.price}>
                        {v.title} — {formatPrice(v.price, locale)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={styles.cartActions}>
                <div className={styles.quantityWrapper}>
                  <button type="button" aria-label={t("decrease")} onClick={() => setQuantity((q) => Math.max(1, q - 1))} className={styles.qtyBtn}>
                    <Minus size={16} />
                  </button>
                  <span className={styles.qtyValue}>{quantity}</span>
                  <button type="button" aria-label={t("increase")} onClick={() => setQuantity((q) => Math.min(999, q + 1))} className={styles.qtyBtn}>
                    <Plus size={16} />
                  </button>
                </div>
                <button className={styles.addToCartBtn} disabled={!canAdd} onClick={handleAddToCart}>
                  <ShoppingCart size={18} /> {t("addToCart")} {quantity > 1 && `(${quantity})`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
