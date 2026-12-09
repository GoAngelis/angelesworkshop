"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Menu, X, ShoppingCart, ShoppingBag, Trash2, Plus, Minus, Search, Loader2, User, LogOut } from "lucide-react";
import styles from "./MobileNavbar.module.css";
import logoImg from "../../../public/logo.png";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCartView } from "@/hooks/useCartView";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { formatPrice, formatRange } from "@/lib/format";
import { CartFooter } from "@/components/Header/Header";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import type { MenuCategory } from "@/lib/catalog";

export default function MobileNavbar({ categories }: { categories: MenuCategory[] }) {
  const t = useTranslations("Header");
  const tc = useTranslations("Common");
  const tCart = useTranslations("Cart");
  const locale = useLocale();
  const router = useRouter();
  const isDesktop = useIsDesktop();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [expandedCats, setExpandedCats] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const { results, loading } = useSearchSuggestions(searchQuery);

  const { setIsModalOpen, user, logout } = useAuth();
  const cart = useCartView();
  const isCartOpen = cart.isCartOpen && !isDesktop;

  const closeAll = () => {
    setIsMenuOpen(false);
    cart.setCartOpen(false);
    setIsSearchOpen(false);
    if (searchQuery) setSearchQuery("");
  };

  const handleAccount = () => {
    closeAll();
    if (user) {
      if (confirm(t("logoutConfirm"))) logout();
    } else {
      setIsModalOpen(true);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      closeAll();
    }
  };

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    setExpandedCats((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  return (
    <nav className={styles.mobileWrapper}>
      <div className={styles.mobileHeader}>
        <button
          className={styles.iconBtn}
          aria-label={t("menu")}
          onClick={() => {
            setIsMenuOpen(true);
            setIsSearchOpen(false);
          }}
        >
          <Menu size={24} />
        </button>

        <Link href="/" className={styles.mobileLogoLink} onClick={closeAll}>
          <Image src={logoImg} alt="ANGELES WORKSHOP" className={styles.mobileLogoImg} priority />
        </Link>

        <div className={styles.rightIcons}>
          <button
            className={styles.iconBtn}
            aria-label={t("searchPlaceholder")}
            onClick={() => {
              setIsSearchOpen(!isSearchOpen);
              setIsMenuOpen(false);
            }}
          >
            {isSearchOpen ? <X size={22} /> : <Search size={22} />}
          </button>

          <button
            className={styles.iconBtn}
            onClick={handleAccount}
            aria-label={user ? t("logout") : t("account")}
            style={{ color: user ? "#9b844f" : "inherit" }}
          >
            {user ? <LogOut size={22} /> : <User size={22} />}
          </button>

          <button
            className={styles.iconBtn}
            aria-label={t("cart")}
            onClick={() => {
              cart.setCartOpen(true);
              setIsSearchOpen(false);
            }}
          >
            <ShoppingCart size={22} />
            {cart.count > 0 && <span className={styles.badge}>{cart.count}</span>}
          </button>
        </div>
      </div>

      <div className={`${styles.searchRow} ${isSearchOpen ? styles.searchActive : ""}`}>
        <form onSubmit={handleSearch} className={styles.searchForm}>
          <input
            type="text"
            placeholder={t("searchPlaceholderMobile")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
          <button type="submit" className={styles.searchBtn} aria-label={t("searchPlaceholder")}>
            {loading ? <Loader2 size={18} className={styles.spinner} /> : <Search size={18} />}
          </button>
        </form>

        {searchQuery.trim().length >= 2 && (
          <div className={styles.mobileSuggestions}>
            {results.length > 0
              ? results.slice(0, 4).map((item) => (
                  <Link key={item._id} href={`/product/${item.slug}`} className={styles.mobSuggestItem} onClick={closeAll}>
                    <img src={item.imageUrl || "/logo.png"} alt={item.title} className={styles.mobSuggestThumb} />
                    <div className={styles.mobSuggestInfo}>
                      <span className={styles.mobSuggestName}>{item.title}</span>
                      {user && (
                        <span className={styles.mobSuggestPrice}>{formatRange(item.priceMin, item.priceMax, locale) ?? "—"}</span>
                      )}
                    </div>
                  </Link>
                ))
              : !loading && <div className={styles.noSuggest}>{t("noResults")}</div>}
          </div>
        )}
      </div>

      {/* Μενού κατηγοριών */}
      <div className={`${styles.sidePanel} ${styles.left} ${isMenuOpen ? styles.active : ""}`}>
        <div className={styles.panelHeader}>
          <LanguageSwitcher />
          <button className={styles.closeBtn} onClick={() => setIsMenuOpen(false)} aria-label={tc("close")}>
            <X size={24} />
          </button>
        </div>
        <div className={styles.panelContent}>
          <Link href="/" className={styles.menuBrandingLink} onClick={closeAll}>
            <Image src={logoImg} alt="ANGELES WORKSHOP" className={styles.panelLogoImg} />
            <span className={styles.menuTagline}>{tc("brand")}</span>
          </Link>

          <div className={styles.navLinks}>
            {categories.map((cat) => (
              <div key={cat._id} className={styles.categoryBlock}>
                <div className={styles.row}>
                  <Link href={`/category/${cat.slug}`} className={styles.categoryLink} onClick={closeAll}>
                    {cat.title?.toLocaleUpperCase(locale)}
                  </Link>
                  {!!cat.subcategories?.length && (
                    <button className={styles.toggleBtn} onClick={(e) => toggleExpand(cat._id, e)}>
                      {expandedCats.includes(cat._id) ? "−" : "+"}
                    </button>
                  )}
                </div>
                {expandedCats.includes(cat._id) && !!cat.subcategories?.length && (
                  <div className={styles.submenu}>
                    {cat.subcategories.map((sub) => (
                      <div key={sub._id} className={styles.subCategoryBlock}>
                        <Link href={`/category/${sub.slug}`} onClick={closeAll} className={styles.subLink}>
                          {sub.title}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Καλάθι */}
      <div className={`${styles.sidePanel} ${styles.right} ${isCartOpen ? styles.active : ""}`}>
        <div className={styles.panelHeader}>
          <span className={styles.cartTitle}>{tCart("title")}</span>
          <button onClick={() => cart.setCartOpen(false)} className={styles.closeBtn} aria-label={tc("close")}>
            <X size={24} />
          </button>
        </div>
        <div className={styles.cartBody}>
          {cart.removedNotice && <p style={{ fontSize: "0.75rem", color: "#d32f2f", padding: "8px 12px" }}>{tCart("itemsRemoved")}</p>}
          {cart.items.length === 0 ? (
            <div className={styles.emptyCartWrapper}>
              <ShoppingBag size={50} color="#ccc" />
              <p>{tCart("empty")}</p>
            </div>
          ) : (
            <div className={styles.cartScrollList}>
              {cart.items.map((item) => (
                <div key={item.key} className={styles.cartItem}>
                  <img src={item.imageUrl || "/logo.png"} alt="" width={60} height={60} className={styles.cartThumb} />
                  <div className={styles.cartItemInfo}>
                    <span className={styles.cartItemTitle}>
                      {item.title}
                      {item.variantTitle ? ` (${item.variantTitle})` : ""}
                    </span>
                    <div className={styles.cartItemControls}>
                      <div className={styles.qtyBox}>
                        <button onClick={() => cart.setQuantity(item.productId, item.variantKey, item.quantity - 1)}>
                          <Minus size={12} />
                        </button>
                        <span>{item.quantity}</span>
                        <button onClick={() => cart.setQuantity(item.productId, item.variantKey, item.quantity + 1)}>
                          <Plus size={12} />
                        </button>
                      </div>
                      {item.lineTotal != null && <span className={styles.priceText}>{formatPrice(item.lineTotal, locale)}</span>}
                      <button
                        onClick={() => cart.removeFromCart(item.productId, item.variantKey)}
                        className={styles.deleteBtn}
                        aria-label={tCart("remove")}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 && <CartFooter styles={styles} mobile />}
      </div>

      {(isMenuOpen || isCartOpen || isSearchOpen) && <div className={styles.overlay} onClick={closeAll} />}
    </nav>
  );
}
