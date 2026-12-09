"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus, ShoppingCart, Lock } from "lucide-react";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import type { PortableTextBlock } from "@portabletext/types";
import styles from "./ProductPage.module.css";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { formatPrice, formatRange } from "@/lib/format";
import type { FullProduct } from "@/lib/catalog";

const ptComponents: PortableTextComponents = {
  block: {
    h1: ({ children }) => <h1 className={styles.descH1}>{children}</h1>,
    h2: ({ children }) => <h2 className={styles.descH2}>{children}</h2>,
    h3: ({ children }) => <h3 className={styles.descH3}>{children}</h3>,
    normal: ({ children }) => <p className={styles.descText}>{children}</p>,
  },
};

export default function ProductPage({ product }: { product: FullProduct }) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const { addToCart } = useCart();
  const { user, setIsModalOpen } = useAuth();

  const [activeTab, setActiveTab] = useState<"description" | "specs">("description");
  const [quantity, setQuantity] = useState(1);
  const [variantKey, setVariantKey] = useState("");
  const [activeImg, setActiveImg] = useState(product.imageUrl ?? "");

  const variants = product.variants;
  const selected = variants.find((v) => v.key === variantKey) ?? null;
  const hasVariants = variants.length > 0;
  const canAdd = hasVariants ? !!selected?.price : !!product.price;

  const priceText = selected
    ? formatPrice(selected.price, locale)
    : (formatRange(product.priceMin, product.priceMax, locale) ?? t("unavailable"));
  const sku = selected?.sku || product.sku;

  const chooseVariant = (key: string) => {
    setVariantKey(key);
    const v = variants.find((x) => x.key === key);
    if (v?.imageUrl) setActiveImg(v.imageUrl);
  };

  const handleAddToCart = () => {
    if (!canAdd) return;
    addToCart({
      productId: product._id,
      variantKey: selected?.key ?? null,
      quantity,
      title: product.title,
      variantTitle: selected?.title ?? null,
      imageUrl: product.imageUrl,
      slug: product.slug,
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.contentWrapper}>
        <section className={styles.imageSection}>
          <div className={styles.mainImageWrapper}>
            {activeImg ? (
              <img src={activeImg} alt={product.title} className={styles.mainImage} />
            ) : (
              <div className={styles.loadingPlaceholder}>—</div>
            )}
          </div>

          {product.gallery.length > 1 && (
            <div className={styles.thumbnails}>
              {product.gallery.map((imgUrl, index) => (
                <div
                  key={imgUrl}
                  className={`${styles.thumb} ${activeImg === imgUrl ? styles.activeThumb : ""}`}
                  onClick={() => setActiveImg(imgUrl)}
                >
                  <img src={imgUrl} alt={t("preview", { n: index + 1 })} loading="lazy" />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.infoSection}>
          {product.category &&
            (product.categorySlug ? (
              <Link href={`/category/${product.categorySlug}`} className={styles.category} style={{ textDecoration: "none" }}>
                {product.category}
              </Link>
            ) : (
              <span className={styles.category}>{product.category}</span>
            ))}
          <h1 className={styles.productName}>{product.title}</h1>
          {sku && <span className={styles.sku}>SKU: {sku}</span>}

          <div className={styles.shortDesc}>{product.shortDesc}</div>

          {user ? (
            <>
              {hasVariants && (
                <div className={styles.variableGroup}>
                  <label className={styles.label}>{t("variantLabel")}</label>
                  <select className={styles.selectInput} value={variantKey} onChange={(e) => chooseVariant(e.target.value)}>
                    <option value="" disabled>
                      {t("selectVariant")}
                    </option>
                    {variants.map((v) => (
                      <option key={v.key} value={v.key} disabled={!v.price}>
                        {v.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={styles.price}>{priceText}</div>

              <div className={styles.cartActions}>
                <div className={styles.quantityWrapper}>
                  <button aria-label={t("decrease")} onClick={() => setQuantity(Math.max(1, quantity - 1))} className={styles.qtyBtn}>
                    <Minus size={16} />
                  </button>
                  <span className={styles.qtyValue}>{quantity}</span>
                  <button aria-label={t("increase")} onClick={() => setQuantity(Math.min(999, quantity + 1))} className={styles.qtyBtn}>
                    <Plus size={16} />
                  </button>
                </div>
                <button className={styles.addToCartBtn} disabled={!canAdd} onClick={handleAddToCart}>
                  <ShoppingCart size={18} /> {t("addToCart")}
                </button>
              </div>
            </>
          ) : (
            <div
              style={{
                backgroundColor: "#fafafa",
                border: "1px dashed #9b844f",
                padding: "25px 20px",
                borderRadius: "6px",
                marginTop: "25px",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <Lock size={28} color="#9b844f" strokeWidth={1.5} />
              <p style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 500, color: "#222", lineHeight: 1.4 }}>{t("loginPrompt")}</p>
              <button
                className={styles.addToCartBtn}
                onClick={() => setIsModalOpen(true)}
                style={{ width: "auto", marginTop: "5px", padding: "12px 25px" }}
              >
                {t("loginButton")}
              </button>
            </div>
          )}

          <img src="/Safecheckout.webp" alt={t("safeCheckout")} className={styles.safeCheckout} />
        </section>
      </div>

      <section className={styles.tabsSection}>
        <div className={styles.tabHeaders}>
          <div
            className={`${styles.tabTitle} ${activeTab === "description" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("description")}
          >
            {t("description")}
          </div>
          <div className={`${styles.tabTitle} ${activeTab === "specs" ? styles.activeTab : ""}`} onClick={() => setActiveTab("specs")}>
            {t("specs")}
          </div>
        </div>
        <div className={styles.tabContent}>
          {activeTab === "description" ? (
            <div className={styles.longDesc}>
              {product.longDesc?.length ? (
                <PortableText value={product.longDesc as PortableTextBlock[]} components={ptComponents} />
              ) : (
                t("noDescription")
              )}
            </div>
          ) : (
            <ul className={styles.specsList}>
              <li>
                <strong>{t("weight")}:</strong> {selected?.weight || product.weight || "-"} gr
              </li>
              <li>
                <strong>{t("dimensions")}:</strong> {selected?.dimensions || product.dimensions || "-"}
              </li>
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
