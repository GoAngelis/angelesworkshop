import "server-only";
import Stripe from "stripe";
import { sanity } from "@/sanity/lib/client";
import { countryName } from "./countries";
import { button, emailCustomer, emailLayout, esc, notifyShop, rowsTable, siteUrl } from "./email";
import type { CartQuote } from "./cart-types";
import type { SessionUser } from "./session";

let stripeClient: Stripe | null = null;
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Λείπει το STRIPE_SECRET_KEY από το .env.local");
  stripeClient ??= new Stripe(key);
  return stripeClient;
}

export interface CheckoutAddress {
  customerName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  zipCode: string;
  countryCode: string;
  notes: string;
}

function orderNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AW-${ymd}-${rand}`;
}

const orderIdFor = (paymentIntentId: string) => `order-${paymentIntentId}`;

/** Δημιουργεί το PaymentIntent στο Stripe και την παραγγελία «σε αναμονή πληρωμής» στο Sanity */
export async function createPendingOrder(params: {
  user: SessionUser;
  quote: CartQuote;
  address: CheckoutAddress;
  ownCourier: boolean;
  locale: string;
}) {
  const { user, quote, address, ownCourier, locale } = params;
  if (quote.total == null) throw new Error("Δεν υπολογίστηκε συνολικό ποσό");
  const number = orderNumber();

  const pi = await stripe().paymentIntents.create({
    amount: Math.round(quote.total * 100),
    currency: "eur",
    automatic_payment_methods: { enabled: true },
    receipt_email: address.email || undefined,
    description: `Angeles Workshop B2B ${number}`,
    metadata: {
      orderNumber: number,
      userId: user._id,
      company: (user.companyName || "").slice(0, 400),
      vat: (user.afm || "").slice(0, 100),
      country: address.countryCode,
      subtotal: quote.subtotal.toFixed(2),
      shipping: (quote.shipping?.cost ?? 0).toFixed(2),
    },
  });

  await sanity.create({
    _id: orderIdFor(pi.id),
    _type: "order",
    orderNumber: number,
    orderDate: new Date().toISOString(),
    status: "pending_payment",
    customer: { _type: "reference", _ref: user._id, _weak: true },
    customerName: address.customerName,
    companyName: user.companyName ?? "",
    afm: user.afm ?? "",
    email: address.email,
    phone: address.phone,
    shippingAddress: {
      street: address.street,
      city: address.city,
      zipCode: address.zipCode,
      countryCode: address.countryCode,
      country: countryName(address.countryCode, "el"),
    },
    notes: address.notes,
    locale,
    items: quote.lines.map((l, i) => ({
      _key: `i${i}`,
      _type: "orderItem",
      productName: l.title,
      variantTitle: l.variantTitle ?? "",
      sku: l.sku ?? "",
      quantity: l.quantity,
      price: l.unitPrice,
      lineTotal: l.lineTotal,
      product: { _type: "reference", _ref: l.productId, _weak: true },
    })),
    subtotal: quote.subtotal,
    shippingCost: quote.shipping?.cost ?? 0,
    shippingMethod: ownCourier ? "own_courier" : "standard",
    shippingZone: quote.shipping?.zoneName ?? "",
    totalWeight: quote.totalWeight,
    totalPrice: quote.total,
    paymentIntentId: pi.id,
  });

  return { clientSecret: pi.client_secret, orderNumber: number, paymentIntentId: pi.id };
}

interface StoredOrder {
  _id: string;
  _rev: string;
  orderNumber: string;
  status: string;
  customerName: string;
  companyName: string;
  afm: string;
  email: string;
  phone: string;
  notes?: string;
  locale?: string;
  shippingAddress?: { street?: string; city?: string; zipCode?: string; countryCode?: string; country?: string };
  items?: { productName: string; variantTitle?: string; sku?: string; quantity: number; price: number; lineTotal: number }[];
  subtotal: number;
  shippingCost: number;
  shippingMethod: string;
  totalPrice: number;
  customer?: { _ref: string };
}

/**
 * Επιβεβαιώνει στο Stripe ότι η πληρωμή ολοκληρώθηκε και περνάει την παραγγελία σε «προς επεξεργασία».
 * Ασφαλές να καλείται πολλές φορές: τα emails φεύγουν μόνο την πρώτη.
 */
export async function finalizeOrder(paymentIntentId: string, userId: string | null) {
  if (!/^pi_[A-Za-z0-9]+$/.test(paymentIntentId)) return { ok: false as const, reason: "invalid" };

  const pi = await stripe().paymentIntents.retrieve(paymentIntentId);
  const order = await sanity.fetch<StoredOrder | null>(`*[_id == $id][0]`, { id: orderIdFor(pi.id) });
  if (!order) return { ok: false as const, reason: "not_found" };
  if (userId && order.customer?._ref !== userId) return { ok: false as const, reason: "not_found" };

  if (pi.status !== "succeeded") {
    return { ok: false as const, reason: pi.status === "processing" ? "processing" : "unpaid", orderNumber: order.orderNumber };
  }
  if (pi.amount !== Math.round(order.totalPrice * 100)) {
    console.error(`Ασυμφωνία ποσού στην παραγγελία ${order.orderNumber}: Stripe ${pi.amount}, παραγγελία ${order.totalPrice}`);
  }

  if (order.status === "pending_payment") {
    try {
      // ifRevisionId: αν δύο αιτήματα έρθουν ταυτόχρονα, μόνο το ένα περνάει
      await sanity.patch(order._id).ifRevisionId(order._rev).set({ status: "processing", paidAt: new Date().toISOString() }).commit();
    } catch {
      return { ok: true as const, orderNumber: order.orderNumber, email: order.email };
    }
    await sendOrderEmails(order);
  }
  return { ok: true as const, orderNumber: order.orderNumber, email: order.email };
}

async function sendOrderEmails(order: StoredOrder) {
  const money = (n: number) => `${Number(n ?? 0).toFixed(2)} €`;
  const a = order.shippingAddress ?? {};
  // Πίνακας προϊόντων και σύνολα, στη γλώσσα του παραλήπτη
  const tables = (en: boolean) => {
    const L = en
      ? { product: "Product", qty: "Qty", total: "Total", subtotal: "Products", shipping: "Shipping", own: "Your own courier", grand: "TOTAL" }
      : { product: "Προϊόν", qty: "Τεμ.", total: "Σύνολο", subtotal: "Αξία προϊόντων", shipping: "Μεταφορικά", own: "Courier του πελάτη", grand: "ΣΥΝΟΛΟ" };
    const items = `<table style="width:100%;border-collapse:collapse;margin-top:15px;font-size:14px">
    <tr style="background:#f5f1e8"><th align="left" style="padding:6px">${L.product}</th><th align="left">SKU</th><th>${L.qty}</th><th align="right" style="padding:6px">${L.total}</th></tr>
    ${(order.items ?? [])
      .map(
        (i) =>
          `<tr><td style="padding:6px;border-bottom:1px solid #eee">${esc(i.productName)}${i.variantTitle ? ` (${esc(i.variantTitle)})` : ""}</td><td style="border-bottom:1px solid #eee">${esc(i.sku)}</td><td align="center" style="border-bottom:1px solid #eee">${i.quantity}</td><td align="right" style="padding:6px;border-bottom:1px solid #eee">${money(i.lineTotal)}</td></tr>`,
      )
      .join("")}
  </table>`;
    const totals = rowsTable([
      [L.subtotal, money(order.subtotal)],
      [L.shipping, order.shippingMethod === "own_courier" ? L.own : money(order.shippingCost)],
      [L.grand, money(order.totalPrice)],
    ]);
    return items + totals;
  };

  await notifyShop(
    `🛒 Νέα παραγγελία ${order.orderNumber} – ${order.companyName || order.customerName} – ${money(order.totalPrice)}`,
    emailLayout(
      `Νέα πληρωμένη παραγγελία ${order.orderNumber}`,
      rowsTable([
        ["Επωνυμία", order.companyName],
        ["ΑΦΜ / VAT", order.afm],
        ["Ονοματεπώνυμο", order.customerName],
        ["Email", order.email],
        ["Τηλέφωνο", order.phone],
        ["Διεύθυνση", [a.street, a.zipCode, a.city, a.country].filter(Boolean).join(", ")],
        ["Σημειώσεις", order.notes],
      ]) +
        tables(false) +
        button(`${siteUrl()}/studio/structure/order;${order._id}`, "ΑΝΟΙΓΜΑ ΣΤΟ STUDIO"),
    ),
  );

  const en = order.locale === "en";
  await emailCustomer(
    order.email,
    en ? `Order confirmation ${order.orderNumber} – Angeles Workshop` : `Επιβεβαίωση παραγγελίας ${order.orderNumber} – Angeles Workshop`,
    emailLayout(
      en ? `Thank you for your order ${order.orderNumber}` : `Ευχαριστούμε για την παραγγελία ${order.orderNumber}`,
      `<p>${
        en
          ? "We have received your payment and will start preparing your order. You will receive the tracking number as soon as it ships."
          : "Λάβαμε την πληρωμή σας και ξεκινάμε την προετοιμασία της παραγγελίας. Θα λάβετε τον αριθμό αποστολής μόλις αποσταλεί."
      }</p>${tables(en)}${button(`${siteUrl()}${en ? "/en" : ""}/account`, en ? "MY ORDERS" : "ΟΙ ΠΑΡΑΓΓΕΛΙΕΣ ΜΟΥ")}`,
    ),
  );
}
