import { ShoppingBag } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { formatPrice } from "@/lib/format";

// Η χρυσή μπάρα με την ελάχιστη παραγγελία (το ποσό έρχεται από τις Ρυθμίσεις καταστήματος)
export default async function PromoBanner({ minOrder }: { minOrder: number }) {
  const t = await getTranslations("Home");
  const locale = await getLocale();
  return (
    <div
      style={{
        backgroundColor: "#8c7851",
        color: "white",
        padding: "12px 20px",
        textAlign: "center",
        fontSize: "0.92rem",
        fontWeight: 600,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        letterSpacing: "0.5px",
        boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
      }}
    >
      <ShoppingBag size={18} />
      <span>
        {t("promo")}{" "}
        <strong style={{ color: "#262626", backgroundColor: "#fff", padding: "2px 8px", borderRadius: "3px", marginLeft: "4px" }}>
          {formatPrice(minOrder, locale)}
        </strong>
      </span>
    </div>
  );
}
