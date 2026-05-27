"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { 
  useStripe, 
  useElements, 
  CardNumberElement, 
  CardExpiryElement, 
  CardCvcElement 
} from '@stripe/react-stripe-js';
import styles from './Checkout.module.css';
import { ChevronLeft, Lock, Truck, Loader2, CreditCard } from 'lucide-react';

export default function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();
  const { cart, totalPrice, totalWeight } = useCart() as any;
  
  const [loading, setLoading] = useState(false);
  const [useOwnShipping, setUseOwnShipping] = useState(false);
  const [formData, setFormData] = useState({
    email: '', firstName: '', lastName: '', address: '',
    city: '', zip: '', phone: '', cardHolder: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const isFormValid = Object.values(formData).every(val => val.trim() !== '');
  
  // Υπολογισμός τελικού ποσού (Αν useOwnShipping, τότε 0 μεταφορικά)
  const shippingFee = useOwnShipping ? 0 : 5.00; // Αντικατάστησε το 5.00 με τη λογική σου
  const grandTotal = totalPrice + shippingFee;

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);

    try {
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart, totalWeight, useOwnShipping }),
      });
      
      const data = await response.json();
      const result = await stripe.confirmCardPayment(data.clientSecret, {
        payment_method: {
          card: elements.getElement(CardNumberElement)!,
          billing_details: { name: formData.cardHolder, email: formData.email },
        },
      });

      if (result.error) alert(result.error.message);
      else if (result.paymentIntent?.status === 'succeeded') window.location.href = '/success';
    } catch (err) {
      console.error(err);
      alert("Κάτι πήγε στραβά με την πληρωμή.");
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) return null;

  return (
    <div className={styles.pageWrapper}>
      <header className={styles.checkoutHeader}>
        <Link href="/" className={styles.backToShop}><ChevronLeft size={20} /> Επιστροφή</Link>
        <div className={styles.secureBadge}><Lock size={16} /> Ασφαλές Checkout</div>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.layout}>
          <section className={styles.formSection}>
            <div className={styles.sectionBlock}>
              <h3 className={styles.sectionTitle}>1. Στοιχεία Αποστολής</h3>
              <div className={styles.inputRow}>
                <input type="text" name="firstName" placeholder="Όνομα" className={styles.inputField} onChange={handleInputChange} required />
                <input type="text" name="lastName" placeholder="Επώνυμο" className={styles.inputField} onChange={handleInputChange} required />
              </div>
              <input type="email" name="email" placeholder="Email" className={styles.inputField} onChange={handleInputChange} required />
              <input type="text" name="address" placeholder="Διεύθυνση" className={styles.inputField} onChange={handleInputChange} required />
              <div className={styles.inputRow}>
                <input type="text" name="city" placeholder="Πόλη" className={styles.inputField} onChange={handleInputChange} required />
                <input type="text" name="zip" placeholder="Τ.Κ." className={styles.inputField} onChange={handleInputChange} required />
              </div>
            </div>

            <div className={styles.sectionBlock}>
              <h3 className={styles.sectionTitle}>2. Μέθοδος Αποστολής</h3>
              <div className={styles.shippingOptions}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '10px' }}>
                  <input type="checkbox" checked={useOwnShipping} onChange={() => setUseOwnShipping(!useOwnShipping)} />
                  <Truck size={20} />
                  <span>Χρήση δικής μου μεταφορικής (0€ μεταφορικά)</span>
                </label>
              </div>
            </div>
          </section>

          <aside className={styles.summarySidebar}>
            <div className={styles.summaryCard}>
              <h3 className={styles.summaryTitle}>Σύνοψη Παραγγελίας</h3>
              
              {/* Payment Details */}
              <input type="text" name="cardHolder" placeholder="Όνομα Κατόχου" className={styles.inputField} onChange={handleInputChange} required />
              <div className={styles.stripeInputWrapper}><CardNumberElement /></div>
              <div className={styles.inputRowStripe}>
                <div className={styles.stripeInputWrapperHalf}><CardExpiryElement /></div>
                <div className={styles.stripeInputWrapperHalf}><CardCvcElement /></div>
              </div>

              <div className={styles.calcTable}>
                <div className={styles.calcRow}><span>Υποσύνολο</span><span>{totalPrice.toFixed(2)} €</span></div>
                <div className={styles.calcRow}><span>Μεταφορικά</span><span>{shippingFee.toFixed(2)} €</span></div>
                <div className={`${styles.calcRow} ${styles.totalFinal}`}><span>ΣΥΝΟΛΟ</span><span>{grandTotal.toFixed(2)} €</span></div>
              </div>

              <button className={`${styles.submitOrderBtn} ${(!isFormValid || loading) ? styles.disabledBtn : ''}`} disabled={!isFormValid || loading} onClick={handleSubmit}>
                {loading ? <Loader2 className={styles.spinner} size={20} /> : 'ΠΛΗΡΩΜΗ & ΟΛΟΚΛΗΡΩΣΗ'}
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}