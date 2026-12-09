import type { Metadata } from "next";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import styles from "./Account.module.css";
import AccountForms, { LoginPrompt } from "./AccountForms";
import { getSession } from "@/lib/session";
import { sanity } from "@/sanity/lib/client";
import { countryName } from "@/lib/countries";
import { formatPrice } from "@/lib/format";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("title"), robots: { index: false } };
}

interface Order {
  _id: string;
  orderNumber: string;
  orderDate: string;
  status: string;
  trackingNumber?: string | null;
  subtotal?: number;
  shippingCost?: number;
  shippingMethod?: string;
  totalPrice: number;
  shippingAddress?: { street?: string; city?: string; zipCode?: string; countryCode?: string } | null;
  items?: { productName: string; variantTitle?: string; sku?: string; quantity: number; price: number; lineTotal: number }[];
}

export default async function AccountPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Account");
  const session = await getSession();

  if (!session) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>{t("title")}</h1>
        </header>
        <div className={styles.card} style={{ maxWidth: 480 }}>
          <p style={{ marginBottom: 16 }}>{t("loginRequired")}</p>
          <LoginPrompt />
        </div>
      </div>
    );
  }

  // Μόνο ολοκληρωμένες παραγγελίες (όχι πληρωμές που εγκαταλείφθηκαν)
  const orders = await sanity.fetch<Order[]>(
    `*[_type == "order" && customer._ref == $id && status != "pending_payment"] | order(orderDate desc) {
      _id, orderNumber, orderDate, status, trackingNumber, subtotal, shippingCost, shippingMethod, totalPrice,
      shippingAddress, items[]{productName, variantTitle, sku, quantity, price, lineTotal}
    }`,
    { id: session._id },
  );

  const currentLocale = await getLocale();
  const date = (iso: string) =>
    new Intl.DateTimeFormat(currentLocale === "en" ? "en-GB" : "el-GR", { dateStyle: "medium" }).format(new Date(iso));
  const money = (n: number | undefined) => formatPrice(n ?? 0, locale);
  const statusLabel = (s: string) => (t.has(`status.${s}`) ? t(`status.${s}`) : s);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.subtitle}>{session.companyName || session.fullName || session.username}</p>
      </header>

      <div className={styles.layout}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>{t("orders")}</h2>
          {orders.length === 0 ? (
            <p className={styles.empty}>{t("noOrders")}</p>
          ) : (
            orders.map((o) => (
              <details key={o._id} className={styles.order}>
                <summary>
                  <span className={styles.orderNumber}>#{o.orderNumber}</span>
                  <span className={styles.orderDate}>{date(o.orderDate)}</span>
                  <span className={`${styles.status} ${styles[`status_${o.status}`] ?? ""}`}>{statusLabel(o.status)}</span>
                  <span className={styles.orderTotal}>{money(o.totalPrice)}</span>
                </summary>
                <div className={styles.orderBody}>
                  {o.trackingNumber && (
                    <div className={styles.tracking}>
                      🚚 {t("tracking")}: <strong>{o.trackingNumber}</strong>
                    </div>
                  )}
                  <table className={styles.items}>
                    <thead>
                      <tr>
                        <th>{t("product")}</th>
                        <th className={styles.num}>{t("qty")}</th>
                        <th className={styles.num}>{t("unitPrice")}</th>
                        <th className={styles.num}>{t("lineTotal")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(o.items ?? []).map((i, idx) => (
                        <tr key={idx}>
                          <td>
                            {i.productName}
                            {i.variantTitle ? ` (${i.variantTitle})` : ""}
                            {i.sku && <span className={styles.sku}>SKU: {i.sku}</span>}
                          </td>
                          <td className={styles.num}>{i.quantity}</td>
                          <td className={styles.num}>{money(i.price)}</td>
                          <td className={styles.num}>{money(i.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className={styles.totals}>
                    <div>
                      <span>{t("subtotal")}</span>
                      <span>{money(o.subtotal)}</span>
                    </div>
                    <div>
                      <span>{t("shipping")}</span>
                      <span>{o.shippingMethod === "own_courier" ? t("ownCourier") : money(o.shippingCost)}</span>
                    </div>
                    <div className={styles.grand}>
                      <span>{t("total")}</span>
                      <span>{money(o.totalPrice)}</span>
                    </div>
                  </div>
                  {o.shippingAddress?.street && (
                    <p className={styles.address}>
                      📦 {[o.shippingAddress.street, o.shippingAddress.zipCode, o.shippingAddress.city, o.shippingAddress.countryCode && countryName(o.shippingAddress.countryCode, locale)]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  )}
                </div>
              </details>
            ))
          )}
        </section>

        <aside>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{t("details")}</h2>
            <dl className={styles.details}>
              <dt>{t("company")}</dt>
              <dd>{session.companyName || "—"}</dd>
              <dt>{t("vat")}</dt>
              <dd>{session.afm || "—"}</dd>
              <dt>{t("name")}</dt>
              <dd>{session.fullName || "—"}</dd>
              <dt>Email</dt>
              <dd>{session.email || "—"}</dd>
              <dt>{t("phone")}</dt>
              <dd>{session.phone || "—"}</dd>
              <dt>{t("country")}</dt>
              <dd>{session.countryCode ? countryName(session.countryCode, locale) : "—"}</dd>
              <dt>Username</dt>
              <dd>{session.username}</dd>
            </dl>
            <p className={styles.note}>
              {t("changeDetails")}{" "}
              <a href="mailto:angelesworkshop.b2b@gmail.com">angelesworkshop.b2b@gmail.com</a>
            </p>
          </section>
          <AccountForms />
        </aside>
      </div>
    </div>
  );
}
