import type { Metadata } from "next";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import styles from "../Checkout.module.css";
import ClearCart from "./ClearCart";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/session";
import { finalizeOrder } from "@/lib/orders";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ payment_intent?: string }>;
};

export const metadata: Metadata = { robots: { index: false } };

// Το Stripe επιστρέφει εδώ μετά την πληρωμή, με ?payment_intent=pi_...
export default async function SuccessPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Success");
  const pi = (await searchParams).payment_intent ?? "";
  const session = await getSession();

  const result = pi ? await finalizeOrder(pi, session?._id ?? null).catch(() => null) : null;
  const state = result?.ok ? "paid" : result && "reason" in result && result.reason === "processing" ? "processing" : "failed";

  return (
    <div className={styles.pageWrapper}>
      <main className={styles.mainContent} style={{ paddingTop: 60 }}>
        <div className={styles.sectionBlock} style={{ maxWidth: 640, margin: "0 auto", textAlign: "center" }}>
          {state === "paid" && (
            <>
              <ClearCart />
              <CheckCircle2 size={56} color="#27ae60" strokeWidth={1.5} style={{ marginBottom: 16 }} />
              <h1 style={{ marginBottom: 16 }}>{t("title")}</h1>
              <p>{t("text")}</p>
              <p style={{ fontSize: "1.6rem", fontWeight: 800, color: "#294038", margin: "12px 0 20px" }}>
                {result?.ok ? result.orderNumber : ""}
              </p>
              <p style={{ color: "#666" }}>{t("next")}</p>
            </>
          )}
          {state === "processing" && (
            <>
              <ClearCart />
              <Clock size={56} color="#8c7851" strokeWidth={1.5} style={{ marginBottom: 16 }} />
              <p>{t("processing")}</p>
            </>
          )}
          {state === "failed" && (
            <>
              <XCircle size={56} color="#d32f2f" strokeWidth={1.5} style={{ marginBottom: 16 }} />
              <p>{t("failed")}</p>
            </>
          )}
          <Link href="/" className={styles.submitOrderBtn} style={{ display: "inline-block", marginTop: 30, padding: "14px 30px", textDecoration: "none", width: "auto" }}>
            {t("continue")}
          </Link>
        </div>
      </main>
    </div>
  );
}
