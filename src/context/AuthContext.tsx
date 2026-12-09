"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { useRouter } from "@/i18n/navigation";

export interface PublicUser {
  username: string;
  companyName: string | null;
  fullName: string | null;
}

interface AuthContextType {
  user: PublicUser | null;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  onLoggedIn: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Ο χρήστης έρχεται έτοιμος από τον server (layout), οπότε δεν υπάρχει
// «αναβόσβημα» τιμών ούτε επιπλέον αίτημα σε κάθε φόρτωση.
export function AuthProvider({ initialUser, children }: { initialUser: PublicUser | null; children: React.ReactNode }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const onLoggedIn = useCallback(() => {
    setIsModalOpen(false);
    router.refresh(); // ξαναφορτώνει τις σελίδες από τον server, τώρα με τιμές
  }, [router]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }, []);

  return (
    <AuthContext.Provider value={{ user: initialUser, isModalOpen, setIsModalOpen, onLoggedIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
