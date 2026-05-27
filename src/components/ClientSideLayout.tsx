"use client";

import React, { useState, useEffect } from 'react';
import Navbar from "@/components/Navbar/Navbar"; 
import MobileNavbar from "@/components/Navbar/MobileNavbar"; 
import Header from "@/components/Header/Header"; 
import Footer from "@/components/Footer/Footer";

// Ορίζουμε το Interface για τις κατηγορίες
interface Category {
  _id: string;
  title: string;
  slug: { current: string };
  subcategories?: Category[];
}

interface ClientSideLayoutProps {
  children: React.ReactNode;
  initialCategories: Category[]; // <--- Προσθήκη του prop από τον Server
}

export default function ClientSideLayout({ children, initialCategories }: ClientSideLayoutProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div style={{ opacity: 0 }}>{children}</div>;
  }

  return (
    <div className="layout-container" style={{ display: 'flex', minHeight: '100vh' }}>
      <div className="desktop-only">
        {/* Περνάμε τις κατηγορίες στο Desktop Navbar */}
        <Navbar initialCategories={initialCategories} />
      </div>

      <div className="main-wrapper" style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        flex: 1, 
        width: '100%' 
      }}>
        <div className="desktop-only">
          {/* Περνάμε τις κατηγορίες στο Header αν χρειάζεται (π.χ. για desktop mega menu ή search) */}
          <Header initialCategories={initialCategories} />
        </div>
        <div className="mobile-only">
          {/* Περνάμε τις κατηγορίες στο Mobile Navbar (Αυτό που διορθώσαμε πριν) */}
          <MobileNavbar initialCategories={initialCategories} />
        </div>
        <main style={{ flex: 1 }}>
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}