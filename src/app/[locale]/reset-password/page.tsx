import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import styles from "../account/Account.module.css";
import ResetForm from "./ResetForm";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Reset" });
  return { title: t("title"), robots: { index: false } };
}

export default async function ResetPasswordPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Reset");
  const token = (await searchParams).token ?? "";

  return (
    <div className={styles.container} style={{ maxWidth: 520 }}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t("title")}</h1>
      </header>
      <div className={styles.card}>
        <ResetForm token={token} />
      </div>
    </div>
  );
}
