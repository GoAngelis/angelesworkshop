"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';

interface AuthContextType {
  isB2BUser: boolean;
  user: any | null;
  loading: boolean;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
  isModalOpen: boolean;
  setIsModalOpen: (val: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [isB2BUser, setIsB2BUser] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false); 

  // 1. Έλεγχος συνδεδεμένου χρήστη στο σωστό endpoint (/api/auth/session)
  const checkSession = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      
      if (res.ok) {
        const data = await res.json();
        
        // Ενημέρωση των states με βάση τη δομή του /api/auth/session/route.ts
        setUser(data.user); // Παίρνει το { username: decoded.username } ή null
        setIsB2BUser(data.isB2BUser || false); // Παίρνει το true/false του έγκρισης
      } else {
        setUser(null);
        setIsB2BUser(false);
      }
    } catch (err) {
      console.error("Check session error:", err);
      setUser(null);
      setIsB2BUser(false);
    } finally {
      setLoading(false);
    }
  };

  // 2. Λογική Αποσύνδεσης (Logout)
  const logout = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      
      if (res.ok) {
        setUser(null);
        setIsB2BUser(false);
        setIsModalOpen(false);
        window.location.href = "/"; // Redirect στην αρχική για καθαρό state παντού
      }
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Έλεγχος με το που αρχικοποιείται το app
  useEffect(() => {
    checkSession();
  }, []);

  return (
    <AuthContext.Provider value={{ 
      isB2BUser, 
      user, 
      loading, 
      logout, 
      checkSession,
      isModalOpen, 
      setIsModalOpen 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}