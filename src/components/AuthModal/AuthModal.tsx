"use client";
import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import styles from './AuthModal.module.css';
import { useAuth } from '@/context/AuthContext'; 

export default function AuthModal() {
  // 1. ΠΡΟΣΘΗΚΗ: Τραβάμε και την checkSession από το Context
  const { isModalOpen, setIsModalOpen, checkSession } = useAuth(); 
  const [view, setView] = useState<'signin' | 'signup'>('signin');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [formData, setFormData] = useState({
    username: '', password: '', fullName: '', companyName: '', email: '', phone: '', afm: '', country: 'Ελλάδα'
  });

  const handleClose = () => {
    setIsModalOpen(false); 
    setMessage({ text: '', type: '' });
  };

  if (!isModalOpen) return null; 

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    const endpoint = view === 'signin' ? '/api/auth/login' : '/api/auth/signup';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Κάτι πήγε στραβά');

      if (view === 'signup') {
        setMessage({ text: 'Η αίτηση υποβλήθηκε! Θα ειδοποιηθείτε μόλις εγκριθεί.', type: 'success' });
        setFormData({
          username: '', password: '', fullName: '', companyName: '', email: '', phone: '', afm: '', country: 'Ελλάδα'
        });
      } else {
        // 2. ΔΙΟΡΘΩΣΗ: Αντί για reload, ενημερώνουμε το Context και κλείνουμε το Modal
        await checkSession(); // Τρέχει το fetch('/api/auth/me') και βάζει τον χρήστη στο user state
        handleClose(); // Κλείνει το Modal ομαλά
      }
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={handleClose}><X size={20} /></button>
        
        <h2>{view === 'signin' ? 'ΣΥΝΔΕΣΗ ΧΡΗΣΤΗ' : 'ΑΙΤΗΣΗ ΕΓΓΡΑΦΗΣ B2B'}</h2>
        
        {message.text && (
          <div className={`${styles.alert} ${styles[message.type]}`}>{message.text}</div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          {view === 'signin' ? (
            <>
              <input type="text" name="username" placeholder="Username" value={formData.username} required onChange={handleChange} />
              <input type="password" name="password" placeholder="Κωδικός" value={formData.password} required onChange={handleChange} />
            </>
          ) : (
            <div className={styles.gridForm}>
              <input type="text" name="username" placeholder="Username *" value={formData.username} required onChange={handleChange} />
              <input type="email" name="email" placeholder="Email *" value={formData.email} required onChange={handleChange} />
              <input type="password" name="password" placeholder="Κωδικός πρόσβασης *" value={formData.password} required onChange={handleChange} />
              <input type="text" name="fullName" placeholder="Ονοματεπώνυμο *" value={formData.fullName} required onChange={handleChange} />
              <input type="text" name="companyName" placeholder="Επωνυμία Εταιρείας" value={formData.companyName} onChange={handleChange} />
              <input type="text" name="phone" placeholder="Τηλέφωνο *" value={formData.phone} required onChange={handleChange} />
              <input type="text" name="afm" placeholder="Α.Φ.Μ. *" value={formData.afm} required onChange={handleChange} />
              <input type="text" name="country" placeholder="Χώρα *" value={formData.country} required onChange={handleChange} />
            </div>
          )}

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? <Loader2 className={styles.spinner} size={18} /> : (view === 'signin' ? 'ΕΙΣΟΔΟΣ' : 'ΥΠΟΒΟΛΗ ΑΙΤΗΣΗΣ')}
          </button>
        </form>

        <div className={styles.switchView}>
          {view === 'signin' ? (
            <p>Δεν έχετε λογαριασμό; <span onClick={() => setView('signup')}>Αίτηση Εγγραφής</span></p>
          ) : (
            <p>Έχετε ήδη λογαριασμό; <span onClick={() => setView('signin')}>Σύνδεση εδώ</span></p>
          )}
        </div>
      </div>
    </div>
  );
}