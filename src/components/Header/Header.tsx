"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { User, LogOut, ShoppingCart, Search, X, ShoppingBag, Trash2, Plus, Minus, Loader2 } from "lucide-react";
import styles from "./Header.module.css";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCartView } from "@/hooks/useCartView";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { formatPrice, formatRange } from "@/lib/format";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function Header() {
  const t = useTranslations("Header");
  const tc = useTranslations("Common");
  const tCart = useTranslations("Cart");
  const locale = useLocale();
  const router = useRouter();
  const isDesktop = useIsDesktop();

  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const { results, loading } = useSearchSuggestions(searchQuery);

  const { setIsModalOpen, user, logout } = useAuth();
  const cart = useCartView();
  const isCartOpen = cart.isCartOpen && isDesktop;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowSuggestions(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.leftSection}>
          <span className={styles.brandText}>{tc("brand")}</span>
        </div>

        <div className={styles.rightSection}>
          <div className={styles.toolsGroup}>
            <LanguageSwitcher style={{ marginRight: 6 }} />

            {user ? (
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Link
                  href="/account"
                  title={t("myAccount")}
                  style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", fontWeight: "bold", color: "#9b844f", textDecoration: "none" }}
                >
                  <User size={20} />
                  {user.companyName || user.username}
                </Link>
                <button
                  className={styles.iconBtn}
                  aria-label={t("logout")}
                  title={t("logout")}
                  onClick={() => {
                    if (confirm(t("logoutConfirm"))) logout();
                  }}
                >
                  <LogOut size={22} style={{ color: "#9b844f" }} />
                </button>
              </div>
            ) : (
              <button className={styles.iconBtn} aria-label={t("account")} title={t("account")} onClick={() => setIsModalOpen(true)}>
                <User size={22} />
              </button>
            )}

            <button className={styles.iconBtn} aria-label={t("cart")} onClick={() => cart.setCartOpen(true)}>
              <ShoppingCart size={22} />
              {cart.count > 0 && <span className={styles.cartBadge}>{cart.count}</span>}
            </button>

            <div className={styles.searchContainer} ref={searchRef}>
              <form className={styles.searchWrapper} onSubmit={handleSearch}>
                <input
                  type="text"
                  placeholder={t("searchPlaceholder")}
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => searchQuery.trim().length >= 2 && setShowSuggestions(true)}
                />
                <button type="submit" className={styles.searchButton} aria-label={t("searchPlaceholder")}>
                  {loading ? <Loader2 size={18} className={styles.spinner} /> : <Search size={18} color="white" />}
                </button>
              </form>

              {showSuggestions && searchQuery.trim().length >= 2 && (
                <div className={styles.suggestionsDropdown}>
                  {results.length > 0 ? (
                    <>
                      {results.map((item) => (
                        <Link
                          key={item._id}
                          href={`/product/${item.slug}`}
                          className={styles.suggestionItem}
                          onClick={() => setShowSuggestions(false)}
                        >
                          <img src={item.imageUrl || "/logo.png"} alt={item.title} className={styles.suggestThumb} />
                          <div className={styles.suggestInfo}>
                            <span className={styles.suggestName}>{item.title}</span>
                            {user && (
                              <span className={styles.suggestPrice}>{formatRange(item.priceMin, item.priceMax, locale) ?? "—"}</span>
                            )}
                          </div>
                        </Link>
                      ))}
                      <button className={styles.viewAllBtn} onClick={handleSearch}>
                        {t("viewAll", { q: searchQuery.trim() })}
                      </button>
                    </>
                  ) : (
                    !loading && <div className={styles.noSuggest}>{t("noResults")}</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className={`${styles.cartDrawer} ${isCartOpen ? styles.cartActive : ""}`} aria-hidden={!isCartOpen}>
        <div className={styles.cartHeader}>
          <h3>{tCart("title")}</h3>
          <button onClick={() => cart.setCartOpen(false)} className={styles.closeBtn} aria-label={tc("close")}>
            <X size={24} />
          </button>
        </div>
        <div className={styles.cartBody}>
          {cart.removedNotice && (
            <p style={{ fontSize: "0.75rem", color: "#d32f2f", padding: "8px 0" }}>{tCart("itemsRemoved")}</p>
          )}
          {cart.items.length === 0 ? (
            <div className={styles.emptyCart}>
              <ShoppingBag size={50} strokeWidth={1} color="#ccc" />
              <p>{tCart("empty")}</p>
            </div>
          ) : (
            <div className={styles.cartItemsList}>
              {cart.items.map((item) => (
                <div key={item.key} className={styles.cartItem}>
                  <img src={item.imageUrl || "/logo.png"} alt="" width={60} height={60} className={styles.cartThumb} />
                  <div className={styles.cartInfo}>
                    <h4>
                      {item.title}
                      {item.variantTitle ? ` (${item.variantTitle})` : ""}
                    </h4>
                    <div className={styles.qtyRow}>
                      <div className={styles.quantityControls}>
                        <button
                          onClick={() => cart.setQuantity(item.productId, item.variantKey, item.quantity - 1)}
                          className={styles.qtyBtn}
                        >
                          <Minus size={14} />
                        </button>
                        <span className={styles.qtyNumber}>{item.quantity}</span>
                        <button
                          onClick={() => cart.setQuantity(item.productId, item.variantKey, item.quantity + 1)}
                          className={styles.qtyBtn}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      {item.lineTotal != null && <span className={styles.itemPrice}>{formatPrice(item.lineTotal, locale)}</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => cart.removeFromCart(item.productId, item.variantKey)}
                    className={styles.removeBtn}
                    aria-label={tCart("remove")}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 && <CartFooter styles={styles} />}
      </div>
      {isCartOpen && <div className={styles.overlay} onClick={() => cart.setCartOpen(false)} />}
    </>
  );
}

// Υποσύνολο, ελάχιστη παραγγελία και κουμπί ολοκλήρωσης (κοινό για desktop/κινητό)
export function CartFooter({ styles, mobile }: { styles: Record<string, string>; mobile?: boolean }) {
  const tCart = useTranslations("Cart");
  const locale = useLocale();
  const { setIsModalOpen } = useAuth();
  const cart = useCartView();

  if (!cart.user) {
    return (
      <div className={styles.cartFooter}>
        <p style={{ fontSize: "0.8125rem", textAlign: "center", margin: "0 0 10px", color: mobile ? "#333" : "#ddd" }}>
          {tCart("loginToOrder")}
        </p>
        <button
          className={styles.checkoutBtn}
          style={{ width: "100%" }}
          onClick={() => {
            cart.setCartOpen(false);
            setIsModalOpen(true);
          }}
        >
          {tCart("checkout")}
        </button>
      </div>
    );
  }

  const remaining = cart.minOrder != null && cart.subtotal != null ? cart.minOrder - cart.subtotal : 0;

  return (
    <div className={styles.cartFooter}>
      <div className={styles.totalRow}>
        <span>{tCart("total")}</span>
        <span>{cart.subtotal != null ? formatPrice(cart.subtotal, locale) : <Loader2 size={16} className={styles.spinner} />}</span>
      </div>

      {cart.quote && !cart.quote.meetsMinimum && (
        <div
          style={{
            color: "#d32f2f",
            background: "#ffebee",
            padding: "8px",
            fontSize: "0.75rem",
            textAlign: "center",
            margin: "10px 0",
            borderRadius: "4px",
          }}
        >
          ⚠️ {tCart("minOrder", { amount: formatPrice(cart.minOrder, locale) })}
          <br />
          {tCart("remaining", { amount: formatPrice(remaining, locale) })}
        </div>
      )}

      {mobile && (
        <p style={{ fontSize: "0.6875rem", color: "#888", textAlign: "center", marginBottom: "10px" }}>
          {tCart("shippingAtCheckout")}
        </p>
      )}

      <Link
        href="/checkout"
        onClick={(e) => {
          if (!cart.canCheckout) e.preventDefault();
          else cart.setCartOpen(false);
        }}
        className={mobile ? styles.checkoutBtn : undefined}
        aria-disabled={!cart.canCheckout}
        style={{
          pointerEvents: cart.canCheckout ? "auto" : "none",
          opacity: cart.canCheckout ? 1 : 0.5,
          display: "block",
          textAlign: "center",
          textDecoration: "none",
        }}
      >
        {mobile ? (
          tCart("checkout")
        ) : (
          <button className={styles.checkoutBtn} disabled={!cart.canCheckout} style={{ width: "100%" }}>
            {tCart("checkout")}
          </button>
        )}
      </Link>
    </div>
  );
}
