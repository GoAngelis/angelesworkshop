// src/components/Navbar/Navbar.tsx
"use client";
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from './Navbar.module.css';
import logoImg from '../../../public/logo.png';

interface Category {
  _id: string;
  title: string;
  slug: { current: string };
  subcategories?: Category[];
}

interface NavbarProps {
  initialCategories: Category[]; // Λήψη των κατηγοριών ως prop από τον server wrapper
}

export default function Navbar({ initialCategories }: NavbarProps) {
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState<string | null>(null);

  const toggleCat = (id: string) => setOpenCat(openCat === id ? null : id);
  const toggleSub = (e: React.MouseEvent, id: string) => {
    e.preventDefault(); 
    e.stopPropagation();
    setOpenSub(openSub === id ? null : id);
  };

  return (
    <aside className={styles.wrapper}>
      <div className={styles.logoContainer}>
        <Link href="/" className={styles.logoLink}>
          {/* Η ΑΛΛΑΓΗ: Αφαιρέθηκε το καρφωτό height={160} που παραμόρφωνε την εικόνα.
            Με το className={styles.logoImg} και το σωστό CSS, το ύψος υπολογίζεται αυτόματα (auto).
          */}
          <Image 
            src={logoImg} 
            alt="ANGELES WORKSHOP" 
            className={styles.logoImg}
            priority 
          />
        </Link>
        <div className={styles.tagline}>ΠΑΡΑΔΟΣΙΑΚΟ ΕΡΓΑΣΤΗΡΙΟ ΑΓΙΟΓΡΑΦΙΑΣ</div>
      </div>

      <nav className={styles.menu}>
        {initialCategories.map((cat) => (
          <div key={cat._id} className={styles.menuItem}>
            <div className={styles.menuHeader}>
              {/* Χρήση Optional Chaining (?.) για προστασία από null/undefined slugs */}
              <Link href={`/category/${cat.slug?.current || ''}`} className={styles.linkText}>
                {cat.title ? cat.title.toUpperCase() : ''}
              </Link>
              
              {cat.subcategories && cat.subcategories.length > 0 && (
                <button className={styles.toggleBtn} onClick={() => toggleCat(cat._id)}>
                  {openCat === cat._id ? '−' : '+'}
                </button>
              )}
            </div>
            
            {openCat === cat._id && cat.subcategories && (
              <div className={styles.submenu}>
                {cat.subcategories.map((sub) => (
                  <div key={sub._id} className={styles.subItem}>
                    <div className={styles.subHeader}>
                      <Link href={`/category/${sub.slug?.current || ''}`} className={styles.subLink}>
                        {sub.title ? sub.title.toUpperCase() : ''}
                      </Link>
                      {sub.subcategories && sub.subcategories.length > 0 && (
                        <button onClick={(e) => toggleSub(e, sub._id)} className={styles.arrowBtn}>
                          {openSub === sub._id ? '▾' : '▸'}
                        </button>
                      )}
                    </div>

                    {openSub === sub._id && sub.subcategories && (
                      <div className={styles.deepMenu}>
                        {sub.subcategories.map(deep => (
                          <Link key={deep._id} href={`/category/${deep.slug?.current || ''}`} className={styles.deepLink}>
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