"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import styles from "./Account.module.css";
import { useAuth } from "@/context/AuthContext";

// Αλλαγή κωδικού και αποσύνδεση
export default function AccountForms() {
  const t = useTranslations("Account");
  const ta = useTranslations("Auth");
  const { logout } = useAuth();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.next !== form.confirm) {
      setMsg({ ok: false, text: t("passwordsDontMatch") });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: form.current, next: form.next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const key = data.error === "wrongPassword" ? "wrongPassword" : null;
        throw new Error(key ? t(key) : ta.has(`errors.${data.error}`) ? ta(`errors.${data.error}`) : ta("errors.generic"));
      }
      setForm({ current: "", next: "", confirm: "" });
      setMsg({ ok: true, text: t("passwordChanged") });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <>
      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{t("changePassword")}</h2>
        <form className={styles.form} onSubmit={submit}>
          <input className={styles.input} type="password" name="current" autoComplete="current-password" placeholder={t("currentPassword")} value={form.current} onChange={set} required />
          <input className={styles.input} type="password" name="next" autoComplete="new-password" minLength={8} placeholder={t("newPassword")} value={form.next} onChange={set} required />
          <input className={styles.input} type="password" name="confirm" autoComplete="new-password" minLength={8} placeholder={t("confirmPassword")} value={form.confirm} onChange={set} required />
          {msg && <div className={`${styles.message} ${msg.ok ? styles.ok : styles.err}`}>{msg.text}</div>}
          <button className={styles.button} disabled={busy}>
            {busy ? "…" : t("savePassword")}
          </button>
          <p className={styles.note} style={{ marginTop: 4 }}>{t("otherDevicesNote")}</p>
        </form>
      </section>
      <section className={styles.card}>
        <button className={styles.secondaryButton} onClick={() => logout()}>
          <LogOut size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          {t("logout")}
        </button>
      </section>
    </>
  );
}

export function LoginPrompt() {
  const t = useTranslations("Product");
  const { setIsModalOpen } = useAuth();
  return (
    <button className={styles.button} style={{ width: "100%" }} onClick={() => setIsModalOpen(true)}>
      {t("loginButton")}
    </button>
  );
}
