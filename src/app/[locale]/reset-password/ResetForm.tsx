"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import styles from "../account/Account.module.css";
import { useAuth } from "@/context/AuthContext";

export default function ResetForm({ token }: { token: string }) {
  const t = useTranslations("Reset");
  const ta = useTranslations("Auth");
  const { setIsModalOpen } = useAuth();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  if (!token) return <p className={`${styles.message} ${styles.err}`}>{t("invalidLink")}</p>;

  if (state === "done") {
    return (
      <>
        <p className={`${styles.message} ${styles.ok}`} style={{ marginBottom: 16 }}>
          {t("done")}
        </p>
        <button className={styles.button} style={{ width: "100%" }} onClick={() => setIsModalOpen(true)}>
          {ta("submitSignin")}
        </button>
      </>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError(t("dontMatch"));
      return;
    }
    setState("busy");
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: form.password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error === "invalidLink"
            ? t("invalidLink")
            : ta.has(`errors.${data.error}`)
              ? ta(`errors.${data.error}`)
              : ta("errors.generic"),
        );
      }
      setState("done");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  };

  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <form className={styles.form} onSubmit={submit}>
      <p style={{ fontSize: "0.95rem", color: "#555", marginBottom: 6 }}>{t("intro")}</p>
      <input className={styles.input} type="password" name="password" autoComplete="new-password" minLength={8} placeholder={t("newPassword")} value={form.password} onChange={set} required />
      <input className={styles.input} type="password" name="confirm" autoComplete="new-password" minLength={8} placeholder={t("confirmPassword")} value={form.confirm} onChange={set} required />
      {error && <div className={`${styles.message} ${styles.err}`}>{error}</div>}
      <button className={styles.button} disabled={state === "busy"}>
        {state === "busy" ? "…" : t("save")}
      </button>
    </form>
  );
}
