"use client";

import React from 'react';
import { ShoppingBag } from 'lucide-react'; // Άλλαξα το Truck με ShoppingBag αφού αφορά το καλάθι/παραγγελία

export default function PromoBanner() {
  return (
    <div style={{
      backgroundColor: '#8c7851', // Το αυθεντικό παλιό χρυσό
      color: 'white',
      padding: '12px 20px',
      textAlign: 'center',
      fontSize: '0.92rem',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px',
      letterSpacing: '0.5px',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
    }}>
      <ShoppingBag size={18} />
      <span>
        Ελάχιστο όριο για την συμπλήρωση της παραγγελίας σας: <strong style={{ color: '#262626', backgroundColor: '#fff', padding: '2px 8px', borderRadius: '3px', marginLeft: '4px' }}>50€</strong>
      </span>
    </div>
  );
}