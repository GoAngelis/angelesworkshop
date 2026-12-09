"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import styles from "./Navbar.module.css";
import logoImg from "../../../public/logo.png";
import { Link } from "@/i18n/navigation";
import type { MenuCategory } from "@/lib/catalog";

// Η σκούρα πλαϊνή μπάρα με τις κατηγορίες (desktop)
export default function Navbar({ categories }: { categories: MenuCategory[] }) {
  const tc = useTranslations("Common");
  const locale = useLocale();
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState<string | null>(null);

  const toggleSub = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenSub(openSub === id ? null : id);
  };

  return (
    <aside className={styles.wrapper}>
      <div className={styles.logoContainer}>
        <Link href="/" className={styles.logoLink}>
          <Image src={logoImg} alt="ANGELES WORKSHOP" className={styles.logoImg} priority />
        </Link>
        <div className={styles.tagline}>{tc("brand")}</div>
      </div>

      <nav className={styles.menu}>
        {categories.map((cat) => (
          <div key={cat._id} className={styles.menuItem}>
            <div className={styles.menuHeader}>
              <Link href={`/category/${cat.slug}`} className={styles.linkText}>
                {cat.title?.toLocaleUpperCase(locale)}
              </Link>
              {!!cat.subcategories?.length && (
                <button className={styles.toggleBtn} onClick={() => setOpenCat(openCat === cat._id ? null : cat._id)}>
                  {openCat === cat._id ? "−" : "+"}
                </button>
              )}
            </div>

            {openCat === cat._id && !!cat.subcategories?.length && (
              <div className={styles.submenu}>
                {cat.subcategories.map((sub) => (
                  <div key={sub._id} className={styles.subItem}>
                    <div className={styles.subHeader}>
                      <Link href={`/category/${sub.slug}`} className={styles.subLink}>
                        {sub.title?.toLocaleUpperCase(locale)}
                      </Link>
                      {!!sub.subcategories?.length && (
                        <button onClick={(e) => toggleSub(e, sub._id)} className={styles.arrowBtn}>
                          {openSub === sub._id ? "▾" : "▸"}
                        </button>
                      )}
                    </div>

                    {openSub === sub._id && !!sub.subcategories?.length && (
                      <div className={styles.deepMenu}>
                        {sub.subcategories.map((deep) => (
                          <Link key={deep._id} href={`/category/${deep.slug}`} className={styles.deepLink}>
                            {deep.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}
