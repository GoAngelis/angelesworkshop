"use client";

import { useState, useEffect } from 'react';
import { Minus, Plus, ShoppingCart, Lock } from 'lucide-react';
import { PortableText } from '@portabletext/react';
import styles from './ProductPage.module.css';
import { useCart } from '@/context/CartContext'; 
import { useAuth } from '@/context/AuthContext'; // 1. Import του AuthContext

const ptComponents = {
  block: {
    h1: ({children}: any) => <h1 className={styles.descH1}>{children}</h1>,
    h2: ({children}: any) => <h2 className={styles.descH2}>{children}</h2>,
    h3: ({children}: any) => <h3 className={styles.descH3}>{children}</h3>,
    normal: ({children}: any) => <p className={styles.descText}>{children}</p>,
  },
};

export default function ProductPage({ initialProduct }: { initialProduct: any }) {
  const product = initialProduct;
  const { addToCart } = useCart(); 
  const { user, setIsModalOpen } = useAuth(); // 2. Χρήση του Auth State
  
  const [activeTab, setActiveTab] = useState<'description' | 'specs'>('description');
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number | null>(null);
  const [activeImg, setActiveImg] = useState("");

  useEffect(() => {
    if (product?.imageUrl) {
      setActiveImg(product.imageUrl);
    }
  }, [product]);

  const selectedVariant = selectedVariantIndex !== null ? product.variants[selectedVariantIndex] : null;

  const renderPriceDisplay = () => {
    if (selectedVariant) {
      return `${selectedVariant.variantPrice.toFixed(2).replace('.', ',')} €`;
    }

    const basePrice = product?.price || 0;
    const variants = (product?.variants || []).filter((v: any) => v != null && v.variantPrice > 0);
    const allValidPrices = [basePrice, ...variants.map((v: any) => v.variantPrice)].filter(p => p > 0);

    if (allValidPrices.length === 0) return "Μη διαθέσιμο";

    const minPrice = Math.min(...allValidPrices);
    const maxPrice = Math.max(...allValidPrices);

    if (minPrice === maxPrice) {
      return `${minPrice.toFixed(2).replace('.', ',')} €`;
    }

    return `${minPrice.toFixed(2).replace('.', ',')} € - ${maxPrice.toFixed(2).replace('.', ',')} €`;
  };

  const currentPrice = selectedVariant ? selectedVariant.variantPrice : product.price;
  const currentSku = selectedVariant ? selectedVariant.variantSku : product.sku;

  const hasVariants = product.variants && product.variants.length > 0;
  const isAddToCartDisabled = hasVariants && selectedVariantIndex === null;

  const handleAddToCart = () => {
    if (!product) return;
    const vName = selectedVariant?.variantTitle || "";
    
    addToCart({
      _id: product._id,
      title: vName ? `${product.title} (${vName})` : product.title,
      price: currentPrice,
      imageUrl: product.imageUrl,
      quantity: quantity,
      weight: product.weight, 
      variantWeight: selectedVariant?.variantWeight 
    });

    window.dispatchEvent(new Event('openCartGlobal'));
  };

  return (
    <div className={styles.container}>
      <div className={styles.contentWrapper}>
        <section className={styles.imageSection}>
          <div className={styles.mainImageWrapper}>
           
            {activeImg ? (
              <img src={activeImg} alt={product?.title} className={styles.mainImage} />
            ) : (
              <div className={styles.loadingPlaceholder}>Φόρτωση...</div>
            )}
          </div>
          
          {product?.gallery && product.gallery.length > 0 && (
            <div className={styles.thumbnails}>
              {[product.imageUrl, ...product.gallery].filter(Boolean).map((imgUrl: string, index: number) => (
                <div 
                  key={index} 
                  className={`${styles.thumb} ${activeImg === imgUrl ? styles.activeThumb : ''}`}
                  onClick={() => setActiveImg(imgUrl)}
                >
                  <img src={imgUrl} alt={`Προεπισκόπηση ${index + 1}`} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.infoSection}>
          <span className={styles.category}>{product?.category}</span>
          <h1 className={styles.productName}>{product?.title}</h1>
          <span className={styles.sku}>SKU: {currentSku}</span>
          
          <div className={styles.shortDesc}>{product?.shortDesc}</div>

          {/* 🔔 3. ΔΥΝΑΜΙΚΟ ΚΛΕΙΔΩΜΑ: Εμφάνιση επιλογών, τιμών & cart actions μόνο αν ο χρήστης είναι συνδεδεμένος */}
          {user ? (
            <>
              {hasVariants && (
                <div className={styles.variableGroup}>
                  <label className={styles.label}>ΕΠΙΛΟΓΗ ΜΕΓΕΘΟΥΣ</label>
                  <select 
                    className={styles.selectInput}
                    value={selectedVariantIndex !== null ? selectedVariantIndex : ""}
                    onChange={(e) => setSelectedVariantIndex(parseInt(e.target.value))}
                  >
                    <option value="" disabled>Επιλέξτε μέγεθος...</option>
                    {product.variants.map((v: any, index: number) => (
                      <option key={index} value={index}>
                        {v.variantTitle}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={styles.price}>
                {renderPriceDisplay()}
              </div>

              <div className={styles.cartActions}>
                <div className={styles.quantityWrapper}>
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className={styles.qtyBtn}><Minus size={16}/></button>
                  <span className={styles.qtyValue}>{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)} className={styles.qtyBtn}><Plus size={16}/></button>
                </div>
                
                <button 
                  className={styles.addToCartBtn} 
                  disabled={isAddToCartDisabled}
                  onClick={handleAddToCart}
                >
                  <ShoppingCart size={18} /> ΠΡΟΣΘΗΚΗ ΣΤΟ ΚΑΛΑΘΙ
                </button>
              </div>
            </>
          ) : (
            /* 🔒 ΑΝ ΔΕΝ ΕΙΝΑΙ ΣΥΝΔΕΔΕΜΕΝΟΣ: Προτροπή για Login / Εγγραφή */
            <div style={{
              backgroundColor: '#fafafa',
              border: '1px dashed #9b844f',
              padding: '25px 20px',
              borderRadius: '6px',
              marginTop: '25px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px'
            }}>
              <Lock size={28} color="#9b844f" strokeWidth={1.5} />
              <p style={{ margin: 0, fontSize: '15px', fontWeight: '500', color: '#222', lineHeight: '1.4' }}>
                Οι τιμές και η δυνατότητα αγοράς είναι ορατές μόνο σε συνδεδεμένους συνεργάτες χονδρικής.
              </p>
              <button 
                className={styles.addToCartBtn}
                onClick={() => setIsModalOpen(true)}
                style={{ width: 'auto', marginTop: '5px', padding: '12px 25px' }}
              >
                ΣΥΝΔΕΘΕΙΤΕ Ή ΕΓΓΡΑΦΕΙΤΕ ΕΔΩ
              </button>
            </div>
          )}
          
          <img src="/Safecheckout.webp" alt="Safe Checkout" className={styles.safeCheckout} />
        </section>
      </div>

      <section className={styles.tabsSection}>
        <div className={styles.tabHeaders}>
          <div 
            className={`${styles.tabTitle} ${activeTab === 'description' ? styles.activeTab : ''}`} 
            onClick={() => setActiveTab('description')}
          >
            ΠΕΡΙΓΡΑΦΗ
          </div>
          <div 
            className={`${styles.tabTitle} ${activeTab === 'specs' ? styles.activeTab : ''}`} 
            onClick={() => setActiveTab('specs')}
          >
            ΧΑΡΑΚΤΗΡΙΣΤΙΚΑ
          </div>
        </div>
        <div className={styles.tabContent}>
          {activeTab === 'description' ? (
            <div className={styles.longDesc}>
              {product?.longDesc ? (
                <PortableText value={product.longDesc} components={ptComponents} />
              ) : (
                "Δεν υπάρχει διαθέσιμη περιγραφή."
              )}
            </div>
          ) : (
            <ul className={styles.specsList}>
              <li><strong>Βάρος:</strong> {selectedVariant?.variantWeight || product?.weight || "-"} gr</li>
              <li><strong>Διαστάσεις:</strong> {selectedVariant?.variantDimensions || product?.dimensions || "-"}</li>
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}