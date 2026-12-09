import "server-only";
import { Resend } from "resend";
import { getShopSettings } from "./shop";

// Αποστολή email μέσω Resend. Χωρίς RESEND_API_KEY απλώς δεν στέλνει.
// Με το onboarding@resend.dev το Resend στέλνει μόνο στο email του λογαριασμού σας.
// Για email προς πελάτες χρειάζεται επιβεβαιωμένο domain και η μεταβλητή RESEND_FROM.
const FROM_DEFAULT = "Angeles Workshop B2B <onboarding@resend.dev>";

export const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
  );
}

export function emailLayout(title: string, body: string): string {
  return `<div style="font-family:sans-serif;max-width:620px;margin:0 auto;padding:20px;border:1px solid #eee;border-radius:5px">
  <h2 style="color:#4a0304;border-bottom:2px solid #9b844f;padding-bottom:10px">${esc(title)}</h2>
  ${body}
</div>`;
}

export function rowsTable(rows: [string, unknown][]): string {
  return `<table style="width:100%;border-collapse:collapse;margin-top:15px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;font-weight:bold;width:170px;vertical-align:top">${esc(k)}</td><td style="padding:6px 0">${esc(v) || "—"}</td></tr>`,
    )
    .join("")}</table>`;
}

export function button(href: string, label: string): string {
  return `<div style="text-align:center;margin-top:28px"><a href="${esc(href)}" style="display:inline-block;padding:12px 24px;background:#4a0304;color:#9b844f;border:1px solid #9b844f;text-decoration:none;font-weight:bold;border-radius:4px">${esc(label)}</a></div>`;
}

async function send(to: string, subject: string, html: string, from = FROM_DEFAULT, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  try {
    const { error } = await new Resend(key).emails.send({ from, to: [to], subject, html, ...(replyTo ? { replyTo } : {}) });
    if (error) console.error("Resend error:", error);
  } catch (err) {
    console.error("Email error:", err);
  }
}

/** Email προς το εργαστήριο (νέα εγγραφή, νέα παραγγελία) */
export async function notifyShop(subject: string, html: string) {
  const { notificationEmail } = await getShopSettings();
  await send(notificationEmail, subject, html);
}

/** Μπορεί το site να στείλει email απευθείας σε πελάτες; (χρειάζεται RESEND_FROM με επιβεβαιωμένο domain) */
export const canEmailCustomers = () => !!process.env.RESEND_FROM && !!process.env.RESEND_API_KEY;

/** Email προς τον πελάτη: μόνο αν έχει οριστεί RESEND_FROM με επιβεβαιωμένο domain */
// Οι απαντήσεις του πελάτη πηγαίνουν στο email ειδοποιήσεων του καταστήματος (π.χ. το Gmail σας)
export async function emailCustomer(to: string | null | undefined, subject: string, html: string) {
  const from = process.env.RESEND_FROM;
  if (!from || !to) return;
  const { notificationEmail } = await getShopSettings();
  await send(to, subject, html, from, notificationEmail);
}
