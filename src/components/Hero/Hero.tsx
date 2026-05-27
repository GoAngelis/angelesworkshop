// src/components/Hero/Hero.tsx
"use client";
import styles from './Hero.module.css';

export default function Hero() {
  return (
    <section className={styles.heroWrapper}>
      {/* Κρατάμε το overlay για ελαφρύ σκοτείνιασμα. Αν θες τη φωτό 100% καθαρή, απλά σβήσε την επόμενη γραμμή */}
      <div className={styles.overlay}></div>
    </section>
  );
}