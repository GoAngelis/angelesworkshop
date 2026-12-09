"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { ChevronLeft, Lock, CreditCard, Loader2, Globe, Truck } from "lucide-react";
import styles from "./Checkout.module.css";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatPrice } from "@/lib/format";
import { isEuCountry } from "@/lib/countries";
import type { CartQuote } from "@/lib/cart-types";

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

interface Props {
  loggedIn: boolean;
  allowOwnCourier: boolean;
  countries: { code: string; name: string }[];
  defaults: { customerName: string; email: string; phone: string; countryCode: string };
}

export default function CheckoutView({ loggedIn, allowOwnCourier, countries, defaults }: Props) {
  const t = useTranslations("Checkout");
  const tp = useTranslations("Product");
  const locale = useLocale();
  const { lines, isLoaded } = useCart();
  const { setIsModalOpen } = useAuth();

  const [address, setAddress] = useState({
    customerName: defaults.customerName,
    email: defaults.email,
    phone: defaults.phone,
    street: "",
    city: "",
    zipCode: "",
    countryCode: defaults.countryCode,
    notes: "",
  });
  const [ownCourier, setOwnCourier] = useState(false);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  // Κλειδί της τρέχουσας επιλογής: αν αλλάξει καλάθι, χώρα ή τρόπος αποστολής,
  // η προηγούμενη τιμολόγηση και η πληρωμή που ξεκίνησε παύουν να ισχύουν.
  const quoteKey = `${locale}|${address.countryCode}|${ownCourier}|${lines
    .map((l) => `${l.productId}:${l.variantKey ?? ""}:${l.quantity}`)
    .join(",")}`;
  const [quoted, setQuoted] = useState<{ key: string; quote: CartQuote } | null>(null);
  const [started, setStarted] = useState<{ key: string; clientSecret: string; total: number } | null>(null);
  const quote = quoted?.quote ?? null;
  const quoting = quoted?.key !== quoteKey;
  const payment = started?.key === quoteKey ? started : null;
  const setPayment = (p: null) => setStarted(p);

  // Τιμολόγηση με μεταφορικά για τη χώρα που επιλέχθηκε
  useEffect(() => {
    if (!loggedIn || !isLoaded || !lines.length) return;
    const ctrl = new AbortController();
    const key = quoteKey;
    fetch("/api/cart/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines, locale, country: address.countryCode || null, ownCourier }),
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((q) => q && setQuoted({ key, quote: q }))
      .catch(() => {});
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- το quoteKey συνοψίζει όλες τις εξαρτήσεις
  }, [quoteKey, loggedIn, isLoaded]);

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setAddress((a) => ({ ...a, [e.target.name]: e.target.value }));

  const addressComplete =
    !!address.customerName.trim() &&
    !!address.email.trim() &&
    !!address.phone.trim() &&
    !!address.street.trim() &&
    !!address.city.trim() &&
    !!address.zipCode.trim() &&
    !!address.countryCode;

  const shippingCost = quote?.shipping?.cost;
  const canContinue =
    addressComplete && !!quote && quote.meetsMinimum && quote.total != null && !quoting && !starting && !!stripePromise;

  const errorText = (key: string) => {
    const map: Record<string, string> = {
      minOrder: "minOrder",
      noShipping: "noShipping",
      cartChanged: "cartChanged",
      addressRequired: "addressRequired",
    };
    if (key === "minOrder" && quote) {
      return t("minOrder", {
        min: formatPrice(quote.minOrderAmount, locale),
        remaining: formatPrice(quote.minOrderAmount - quote.subtotal, locale),
      });
    }
    return map[key] ? t(map[key]) : t("paymentError");
  };

  const startPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canContinue) return;
    setStarting(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines, locale, address, ownCourier }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.quote) setQuoted({ key: quoteKey, quote: data.quote });
        throw new Error(data.error || "payment");
      }
      setStarted({ key: quoteKey, clientSecret: data.clientSecret, total: data.total });
    } catch (err) {
      setError(errorText((err as Error).message));
    } finally {
      setStarting(false);
    }
  };

  const elementsOptions = useMemo(
    () =>
      payment
        ? {
            clientSecret: payment.clientSecret,
            locale: (locale === "el" ? "el" : "en") as "el" | "en",
            appearance: {
              theme: "stripe" as const,
              variables: { colorPrimary: "#294038", fontFamily: "Alegreya Sans, sans-serif", borderRadius: "8px" },
            },
          }
        : null,
    [payment, locale],
  );

  const header = (
    <header className={styles.checkoutHeader}>
      <Link href="/" className={styles.backToShop}>
        <ChevronLeft size={20} /> {t("back")}
      </Link>
      <div className={styles.secureBadge}>
        <Lock size={16} /> {t("secure")}
      </div>
    </header>
  );

  if (!loggedIn || (isLoaded && !lines.length)) {
    return (
      <div className={styles.pageWrapper}>
        {header}
        <main className={styles.mainContent}>
          <div className={styles.sectionBlock} style={{ textAlign: "center" }}>
            <p style={{ marginBottom: 20 }}>{!loggedIn ? t("loginRequired") : t("empty")}</p>
            {!loggedIn && (
              <button className={styles.submitOrderBtn} style={{ maxWidth: 320, margin: "0 auto" }} onClick={() => setIsModalOpen(true)}>
                {tp("loginButton")}
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      {header}
      <main className={styles.mainContent}>
        <div className={styles.layout}>
          <section className={styles.formSection}>
            <form id="address-form" onSubmit={startPayment}>
              <fieldset disabled={!!payment} style={{ border: "none", padding: 0, margin: 0 }}>
                <div className={styles.sectionBlock}>
                  <h3 className={styles.sectionTitle}>{t("step1")}</h3>
                  <div className={styles.selectWrapper}>
                    <Globe size={18} className={styles.inputIconLeft} />
                    <select name="countryCode" className={styles.inputFieldSelect} value={address.countryCode} onChange={set} required>
                      <option value="" disabled>
                        —
                      </option>
                      {countries.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input name="customerName" placeholder={t("customerName")} className={styles.inputField} value={address.customerName} onChange={set} required autoComplete="name" />
                  <div className={styles.inputRow}>
                    <input type="email" name="email" placeholder={t("email")} className={styles.inputField} value={address.email} onChange={set} required autoComplete="email" />
                    <input type="tel" name="phone" placeholder={t("phone")} className={styles.inputField} value={address.phone} onChange={set} required autoComplete="tel" />
                  </div>
                  <input name="street" placeholder={t("street")} className={styles.inputField} value={address.street} onChange={set} required autoComplete="street-address" />
                  <div className={styles.inputRow}>
                    <input name="city" placeholder={t("city")} className={styles.inputField} value={address.city} onChange={set} required autoComplete="address-level2" />
                    <input name="zipCode" placeholder={t("zip")} className={styles.inputField} value={address.zipCode} onChange={set} required autoComplete="postal-code" />
                  </div>
                  <textarea name="notes" placeholder={t("notes")} className={styles.inputField} value={address.notes} onChange={set} rows={3} style={{ fontFamily: "inherit", resize: "vertical" }} />
                </div>

                <div className={styles.sectionBlock}>
                  <h3 className={styles.sectionTitle}>{t("step2")}</h3>
                  <div className={styles.shippingOptions} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <label style={{ display: "flex", alignItems: "center", cursor: "pointer", gap: "10px" }}>
                      <input type="radio" name="ship" checked={!ownCourier} onChange={() => setOwnCourier(false)} />
                      <Truck size={20} /> <span>{t("standard")}</span>
                    </label>
                    {quote?.shipping && !ownCourier && (
                      <div style={{ fontSize: "0.8125rem", color: "#666", paddingLeft: 30 }}>
                        {quote.shipping.deliveryTime && <div>{t("deliveryTime", { time: quote.shipping.deliveryTime })}</div>}
                        {quote.shipping.freeShippingOver != null && quote.shipping.freeShippingOver > 0 && (
                          <div>{t("freeOver", { amount: formatPrice(quote.shipping.freeShippingOver, locale) })}</div>
                        )}
                        {quote.shipping.cost == null && <div style={{ color: "#d32f2f" }}>{t("noShipping")}</div>}
                      </div>
                    )}
                    {allowOwnCourier && (
                      <>
                        <label style={{ display: "flex", alignItems: "center", cursor: "pointer", gap: "10px" }}>
                          <input type="radio" name="ship" checked={ownCourier} onChange={() => setOwnCourier(true)} />
                          <Truck size={20} /> <span>{t("ownCourier")}</span>
                        </label>
                        {ownCourier && <div style={{ fontSize: "0.8125rem", color: "#666", paddingLeft: 30 }}>{t("ownCourierNote")}</div>}
                      </>
                    )}
                    {address.countryCode && address.countryCode !== "GR" && !isEuCountry(address.countryCode) && (
                      <div style={{ fontSize: "0.75rem", color: "#8c7851" }}>{t("customsNote")}</div>
                    )}
                  </div>
                </div>
              </fieldset>
            </form>
          </section>

          <aside className={styles.summarySidebar}>
            <div className={styles.summaryCard}>
              <h3 className={styles.summaryTitle}>{t("summary")}</h3>

              <div className={styles.itemList}>
                {(quote?.lines ?? []).map((l) => (
                  <div key={`${l.productId}-${l.variantKey}`} className={styles.summaryItem}>
                    <div className={styles.itemThumbWrapper}>
                      <img src={l.imageUrl || "/logo.png"} alt="" width={60} height={60} className={styles.itemThumb} />
                      <span className={styles.itemQtyBadge}>{l.quantity}</span>
                    </div>
                    <span className={styles.itemName}>
                      {l.title}
                      {l.variantTitle ? ` (${l.variantTitle})` : ""}
                    </span>
                    <span className={styles.itemPrice}>{formatPrice(l.lineTotal, locale)}</span>
                  </div>
                ))}
              </div>

              <div className={styles.calcTable}>
                <div className={styles.calcRow}>
                  <span>{t("subtotal")}</span>
                  <span>{quote ? formatPrice(quote.subtotal, locale) : "…"}</span>
                </div>
                <div className={styles.calcRow}>
                  <span>{t("shipping")}</span>
                  <span style={{ color: shippingCost === 0 ? "#27ae60" : "inherit" }}>
                    {quoting || shippingCost === undefined ? "…" : shippingCost === null ? "—" : shippingCost === 0 ? t("free") : formatPrice(shippingCost, locale)}
                  </span>
                </div>
                {quote && quote.totalWeight > 0 && (
                  <div className={styles.calcRow} style={{ fontSize: "0.75rem" }}>
                    <span>{t("weight", { kg: (quote.totalWeight / 1000).toLocaleString(locale, { maximumFractionDigits: 2 }) })}</span>
                  </div>
                )}
                <div className={styles.totalFinal}>
                  <span>{t("total")}</span>
                  <span>{quote?.total != null ? formatPrice(quote.total, locale) : "—"}</span>
                </div>
              </div>

              {quote && !quote.meetsMinimum && (
                <p style={{ color: "#d32f2f", background: "#ffebee", padding: 10, borderRadius: 6, fontSize: "0.8125rem", marginBottom: 15 }}>
                  {errorText("minOrder")}
                </p>
              )}
              {error && (
                <p style={{ color: "#d32f2f", background: "#ffebee", padding: 10, borderRadius: 6, fontSize: "0.8125rem", marginBottom: 15 }}>{error}</p>
              )}

              {!payment ? (
                <button
                  type="submit"
                  form="address-form"
                  className={`${styles.submitOrderBtn} ${!canContinue ? styles.disabledBtn : ""}`}
                  disabled={!canContinue}
                >
                  {starting ? <Loader2 className={styles.spinner} /> : t("continue")}
                </button>
              ) : (
                stripePromise &&
                elementsOptions && (
                  <div className={styles.paymentAccordion}>
                    <div className={styles.accordionHeader}>
                      <CreditCard size={18} />
                      <span>{t("step3")}</span>
                    </div>
                    <div className={styles.accordionContent}>
                      <Elements stripe={stripePromise} options={elementsOptions}>
                        <PaymentForm total={payment.total} email={address.email} name={address.customerName} />
                      </Elements>
                      <button
                        type="button"
                        onClick={() => setPayment(null)}
                        style={{ background: "none", border: "none", color: "#8c7851", textDecoration: "underline", cursor: "pointer", marginTop: 10, fontSize: "0.8125rem" }}
                      >
                        {t("editDetails")}
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function PaymentForm({ total, email, name }: { total: number; email: string; name: string }) {
  const t = useTranslations("Checkout");
  const locale = useLocale();
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  const pay = async () => {
    if (!stripe || !elements) return;
    setPaying(true);
    setError("");
    const returnUrl = `${window.location.origin}${locale === "en" ? "/en" : ""}/checkout/success`;
    const { error: err } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl, receipt_email: email, payment_method_data: { billing_details: { name, email } } },
    });
    // Αν δεν υπάρχει σφάλμα, ο browser έχει ήδη μεταφερθεί στη σελίδα επιβεβαίωσης
    if (err) setError(err.message || t("paymentError"));
    setPaying(false);
  };

  return (
    <>
      <PaymentElement options={{ layout: "tabs" }} />
      {error && <p style={{ color: "#d32f2f", fontSize: "0.8125rem", marginTop: 12 }}>{error}</p>}
      <button
        type="button"
        className={`${styles.submitOrderBtn} ${!stripe || paying ? styles.disabledBtn : ""}`}
        disabled={!stripe || paying}
        onClick={pay}
        style={{ marginTop: 20 }}
      >
        {paying ? <Loader2 className={styles.spinner} /> : t("pay", { amount: formatPrice(total, locale) })}
      </button>
    </>
  );
}
