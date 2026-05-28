// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext"; // Import το Provider
import NavbarWrapper from "@/components/NavbarWrapper"; // <--- Αλλαγή εδώ
import AuthModal from "@/components/AuthModal/AuthModal";
import { CartProvider } from "@/context/CartContext";
import CookieBanner from "@/components/CookieBanner";
import DisableRightClick from "@/components/DisableRightClick";

export const metadata: Metadata = {
  title: {
    default: "Angeles Workshop | ΠΑΡΑΔΟΣΙΑΚΟ ΕΡΓΑΣΤΗΡΙΟ ΑΓΙΟΓΡΑΦΙΑΣ",
    template: "%s | AngelesWorkshop"
  },
  description: "Αυθεντικές βυζαντινές αγιογραφίες, εκκλησιαστικά είδη και παραδοσιακά χειροποιήματα.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#294038",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el">
      <body suppressHydrationWarning={true}>
        {/* Εδώ προσθέσαμε το component για την προστασία */}
        <DisableRightClick />
        
        <AuthProvider> 
          <CartProvider>
            <NavbarWrapper>
              {children}
            </NavbarWrapper>
            <AuthModal /> {/* Εδώ! Πρέπει να είναι μέσα στο AuthProvider */}
          </CartProvider>
        </AuthProvider>
        <CookieBanner /> 
      </body>
    </html>
  );
}
