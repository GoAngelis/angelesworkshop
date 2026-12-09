import { getTranslations, setRequestLocale } from "next-intl/server";
import Hero from "@/components/Hero/Hero";
import Features from "@/components/Features/Features";
import BestSellers from "@/components/BestSellers/BestSellers";
import AboutStudio from "@/components/AboutStudio/AboutStudio";
import ThemeGrid from "@/components/ThemeGrid/ThemeGrid";
import PromoBanner from "@/components/PromoBanner";
import { getSession } from "@/lib/session";
import { featuredProducts } from "@/lib/catalog";
import { getShopSettings } from "@/lib/shop";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Themes");
  const [session, settings] = await Promise.all([getSession(), getShopSettings()]);
  const featured = await featuredProducts(locale, !!session);

  return (
    <main>
      <Hero />
      <PromoBanner minOrder={settings.minOrderAmount} />
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 20px" }}>
        <Features />
        <BestSellers products={featured} />
        <AboutStudio />
        <section style={{ padding: "60px 0" }}>
          <h2
            style={{
              textAlign: "center",
              textTransform: "uppercase",
              letterSpacing: "2px",
              color: "#294038",
              marginBottom: "40px",
            }}
          >
            {t("heading")}
          </h2>
          <ThemeGrid />
        </section>
      </div>
    </main>
  );
}
