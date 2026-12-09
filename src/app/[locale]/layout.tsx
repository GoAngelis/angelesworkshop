import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import "../globals.css";
import { routing } from "@/i18n/routing";
import { getSession } from "@/lib/session";
import { menuCategories } from "@/lib/catalog";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import Navbar from "@/components/Navbar/Navbar";
import MobileNavbar from "@/components/Navbar/MobileNavbar";
import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import AuthModal from "@/components/AuthModal/AuthModal";
import CookieBanner from "@/components/CookieBanner";
import DisableRightClick from "@/components/DisableRightClick";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    title: { default: t("title"), template: "%s | Angeles Workshop" },
    description: t("description"),
    metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
    alternates: { languages: { el: "/", en: "/en" } },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#294038",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [session, categories] = await Promise.all([getSession(), menuCategories(locale)]);
  const publicUser = session
    ? { username: session.username, companyName: session.companyName, fullName: session.fullName }
    : null;

  return (
    <html lang={locale}>
      <body suppressHydrationWarning>
        <NextIntlClientProvider>
          <DisableRightClick />
          <AuthProvider initialUser={publicUser}>
            <CartProvider>
              <div className="layout-container" style={{ display: "flex", minHeight: "100vh" }}>
                <Navbar categories={categories} />
                <div className="main-wrapper" style={{ display: "flex", flexDirection: "column", flex: 1, width: "100%" }}>
                  <Header />
                  <MobileNavbar categories={categories} />
                  <main style={{ flex: 1 }}>{children}</main>
                  <Footer />
                </div>
              </div>
              <AuthModal />
            </CartProvider>
          </AuthProvider>
          <CookieBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
