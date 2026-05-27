"use client";

import { useState } from 'react';
import Link from 'next/link';
import styles from './ProductCard.module.css';
import QuickView from '@/components/QuickView/QuickView';
import { useAuth } from '@/context/AuthContext'; // 1. Import του AuthContext

export default function ProductCard({ product }: { product: any }) {
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const { user } = useAuth(); // 2. Λήψη του user state

  // Διόρθωση για το slug: αν είναι αντικείμενο παίρνουμε το .current, αν είναι string το κρατάμε
  const productSlug = product?.slug?.current || product?.slug;
  
  // Διόρθωση για τον τίτλο: αν δεν υπάρχει title (από το search), δοκιμάζουμε το name
  const productTitle = product?.title || product?.name;

  const getPrice = () => {
    const base = Number(product?.price) || 0;
    const vPrices = (product?.variants || [])
      .map((v: any) => Number(v?.variantPrice || 0))
      .filter((p: number) => p > 0);

    const all = base > 0 ? [base, ...vPrices] : vPrices;

    if (all.length === 0) return "5,00 € - 90,00 €"; 

    const min = Math.min(...all);
    const max = Math.max(...all);

    return min === max 
      ? `${min.toFixed(2).replace('.', ',')} €` 
      : `${min.toFixed(2).replace('.', ',')} € - ${max.toFixed(2).replace('.', ',')} €`;
  };

  return (
    <>
      <div className={styles.card}>
        <div className={styles.imageWrapper}>
          <Link href={`/product/${productSlug}`}>
            <img 
              src={product?.imageUrl || '/placeholder.jpg'} 
              alt={productTitle} 
              className={styles.image} 
            />
          </Link>
          
          {/* 🔔 3. ΕΜΦΑΝΙΣΗ ΓΡΗΓΟΡΗΣ ΜΑΤΙΑΣ ΜΟΝΟ ΣΕ ΣΥΝΔΕΔΕΜΕΝΟΥΣ */}
          {user && (
            <button 
              className={styles.quickViewBtn} 
              onClick={(e) => {
                e.preventDefault();
                setIsQuickViewOpen(true);
              }}
            >
              ΓΡΗΓΟΡΗ ΜΑΤΙΑ
            </button>
          )}
        </div>

        <div className={styles.content}>
          <Link href={`/product/${productSlug}`} className={styles.title}>
            {productTitle}
          </Link>
          
          {product?.shortDesc && (
            <p className={styles.shortDescription}>
              {product.shortDesc.length > 80 
                ? `${product.shortDesc.substring(0, 80)}...` 
                : product.shortDesc}
            </p>
          )}
          
          {/* 🔔 4. ΕΛΕΓΧΟΣ ΤΙΜΗΣ: Αν δεν έχει γίνει login, κρύβουμε την τιμή */}
          <div className={styles.priceRange}>
            {user ? (
              getPrice()
            ) : (
              <span className={styles.b2bPlaceholder} style={{ 
                color: '#9b844f', 
                fontSize: '13px', 
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Μόνο για συνεργάτες B2B
              </span>
            )}
          </div>
          
          <div className={styles.stockInfo}>
            <span className={styles.dot}></span> In Stock
          </div>
        </div>
      </div>

      {/* Σιγουριά ότι το QuickView δεν θα ανοίξει αν κάποιος παρακάμψει το κουμπί */}
      {isQuickViewOpen && user && (
        <QuickView product={product} onClose={() => setIsQuickViewOpen(false)} />
      )}
    </>
  );
}