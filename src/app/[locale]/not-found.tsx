import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("Common");
  return (
    <div style={{ textAlign: "center", padding: "100px 20px" }}>
      <h1 style={{ color: "#4a0304", marginBottom: 20 }}>{t("notFoundTitle")}</h1>
      <Link href="/" style={{ color: "#8c7851", fontWeight: 700 }}>
        {t("backHome")}
      </Link>
    </div>
  );
}
