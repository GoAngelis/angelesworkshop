import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CheckoutView from "./CheckoutView";
import { getSession } from "@/lib/session";
import { getShopSettings } from "@/lib/shop";
import { countryOptions } from "@/lib/countries";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return { title: t("secure"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [session, settings] = await Promise.all([getSession(), getShopSettings()]);

  return (
    <CheckoutView
      loggedIn={!!session}
      allowOwnCourier={settings.allowOwnCourier}
      countries={countryOptions(locale)}
      defaults={{
        customerName: session?.fullName ?? "",
        email: session?.email ?? "",
        phone: session?.phone ?? "",
        countryCode: session?.countryCode ?? (locale === "el" ? "GR" : ""),
      }}
    />
  );
}
