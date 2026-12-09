"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { X, Loader2 } from "lucide-react";
import styles from "./AuthModal.module.css";
import { useAuth } from "@/context/AuthContext";
import { countryOptions, isEuCountry } from "@/lib/countries";

type VatState = { status: "idle" | "checking" | "valid" | "format_ok" | "unavailable" | "not_eu" | "invalid"; name?: string | null; errorKey?: string | null };

const EMPTY = {
  username: "",
  password: "",
  fullName: "",
  companyName: "",
  email: "",
  phone: "",
  afm: "",
  country: "",
};

export default function AuthModal() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const { isModalOpen, setIsModalOpen, onLoggedIn } = useAuth();
  const [view, setView] = useState<"signin" | "signup" | "forgot">("signin");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" | "" }>({ text: "", type: "" });
  const [form, setForm] = useState({ ...EMPTY, country: locale === "el" ? "GR" : "" });
  const [vat, setVat] = useState<VatState>({ status: "idle" });
  const countries = useMemo(() => countryOptions(locale), [locale]);

  // Esc κλείνει το παράθυρο
  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsModalOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isModalOpen, setIsModalOpen]);

  if (!isModalOpen) return null;

  const errorText = (key?: string | null) => {
    const k = key && t.has(`errors.${key}`) ? key : "generic";
    return t(`errors.${k}`);
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setMessage({ text: "", type: "" });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (name === "afm" || name === "country") setVat({ status: "idle" });
  };

  // Έλεγχος ΑΦΜ/VAT μόλις ο χρήστης φύγει από το πεδίο
  const checkVat = async () => {
    if (!form.afm.trim() || !form.country) return;
    setVat({ status: "checking" });
    try {
      const res = await fetch("/api/vat/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vat: form.afm, country: form.country }),
      });
      const data = await res.json();
      setVat(res.ok ? data : { status: "idle" });
    } catch {
      setVat({ status: "idle" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: "", type: "" });
    const endpoint = { signin: "/api/auth/login", signup: "/api/auth/signup", forgot: "/api/auth/forgot" }[view];
    const payload =
      view === "signin"
        ? { username: form.username, password: form.password }
        : view === "forgot"
          ? { email: form.email, locale }
          : { ...form, locale };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);

      if (view === "forgot") {
        setMessage({ text: t("forgotSent"), type: "success" });
      } else if (view === "signup") {
        setMessage({ text: t("signupSuccess"), type: "success" });
        setForm({ ...EMPTY, country: form.country });
        setVat({ status: "idle" });
      } else {
        setForm({ ...EMPTY, country: form.country });
        handleClose();
        onLoggedIn();
      }
    } catch (err) {
      setMessage({ text: errorText((err as Error).message), type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const vatHelp = form.country === "GR" ? t("vatHelpGr") : isEuCountry(form.country) ? t("vatHelpEu") : t("vatHelpOther");
  const vatFeedback = (() => {
    switch (vat.status) {
      case "checking":
        return { text: t("vatChecking"), color: "#aaa" };
      case "valid":
        return { text: vat.name ? t("vatValidName", { name: vat.name }) : t("vatValid"), color: "#8ce6c1" };
      case "format_ok":
        return { text: t("vatFormatOk"), color: "#8ce6c1" };
      case "unavailable":
        return { text: t("vatUnavailable"), color: "#e6c88c" };
      case "not_eu":
        return { text: t("vatNotEu"), color: "#e6c88c" };
      case "invalid":
        return { text: errorText(vat.errorKey), color: "#ff888a" };
      default:
        return { text: vatHelp, color: "#888" };
    }
  })();

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{ maxHeight: "92vh", overflowY: "auto" }}
      >
        <button className={styles.closeBtn} onClick={handleClose} aria-label="Close">
          <X size={20} />
        </button>

        <h2>{view === "signin" ? t("signinTitle") : view === "forgot" ? t("forgotTitle") : t("signupTitle")}</h2>

        {message.text && <div className={`${styles.alert} ${styles[message.type]}`}>{message.text}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          {view === "forgot" ? (
            <>
              <p style={{ fontSize: "0.85rem", color: "#bbb", margin: 0, lineHeight: 1.5 }}>{t("forgotIntro")}</p>
              <input type="text" name="email" autoComplete="email" placeholder={t("usernameOrEmail")} value={form.email} required onChange={handleChange} />
            </>
          ) : view === "signin" ? (
            <>
              <input type="text" name="username" autoComplete="username" placeholder={t("usernameOrEmail")} value={form.username} required onChange={handleChange} />
              <input type="password" name="password" autoComplete="current-password" placeholder={t("password")} value={form.password} required onChange={handleChange} />
            </>
          ) : (
            <>
              <div className={styles.gridForm}>
                <input type="text" name="companyName" placeholder={t("company")} value={form.companyName} required onChange={handleChange} />
                <input type="text" name="fullName" placeholder={t("fullName")} value={form.fullName} required onChange={handleChange} />
                <select name="country" value={form.country} required onChange={handleChange} aria-label={t("country")}>
                  <option value="" disabled>
                    {t("country")}
                  </option>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input type="text" name="afm" placeholder={t("vat")} value={form.afm} required onChange={handleChange} onBlur={checkVat} />
              </div>
              <p style={{ fontSize: "0.75rem", color: vatFeedback.color, margin: "-6px 0 0", minHeight: 16 }}>{vatFeedback.text}</p>
              <div className={styles.gridForm}>
                <input type="email" name="email" autoComplete="email" placeholder={t("email")} value={form.email} required onChange={handleChange} />
                <input type="tel" name="phone" autoComplete="tel" placeholder={t("phone")} value={form.phone} required onChange={handleChange} />
                <input type="text" name="username" autoComplete="username" placeholder={t("username")} value={form.username} required onChange={handleChange} />
                <input type="password" name="password" autoComplete="new-password" minLength={8} placeholder={t("newPassword")} value={form.password} required onChange={handleChange} />
              </div>
            </>
          )}

          <button type="submit" className={styles.submitBtn} disabled={loading || vat.status === "checking"}>
            {loading ? (
              <Loader2 className={styles.spinner} size={18} />
            ) : view === "signin" ? (
              t("submitSignin")
            ) : view === "forgot" ? (
              t("forgotSubmit")
            ) : (
              t("submitSignup")
            )}
          </button>
        </form>

        <div className={styles.switchView}>
          {view === "signin" && (
            <p style={{ marginBottom: 10 }}>
              <span onClick={() => { setView("forgot"); setMessage({ text: "", type: "" }); }} style={{ marginLeft: 0 }}>
                {t("forgotLink")}
              </span>
            </p>
          )}
          {view === "forgot" ? (
            <p>
              <span onClick={() => { setView("signin"); setMessage({ text: "", type: "" }); }} style={{ marginLeft: 0 }}>
                ← {t("signinLink")}
              </span>
            </p>
          ) : view === "signin" ? (
            <p>
              {t("noAccount")}
              <span onClick={() => { setView("signup"); setMessage({ text: "", type: "" }); }}>{t("signupLink")}</span>
            </p>
          ) : (
            <p>
              {t("haveAccount")}
              <span onClick={() => { setView("signin"); setMessage({ text: "", type: "" }); }}>{t("signinLink")}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
