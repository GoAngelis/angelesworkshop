"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import CookieConsent from "react-cookie-consent";
import Modal from "@/components/Modal/Modal";
import "./CookieBanner.css";

export default function CookieBanner() {
  const t = useTranslations("Cookies");
  const tf = useTranslations("Footer");
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <>
      <CookieConsent
        location="none"
        buttonText={t("accept")}
        declineButtonText={t("decline")}
        enableDeclineButton
        cookieName="angelesworkshop_cookie_consent"
        disableStyles
        containerClasses="cookie-container-main"
        buttonWrapperClasses="cookie-button-wrapper"
        buttonStyle={{
          background: "#8c7851",
          color: "white",
          fontSize: "0.8125rem",
          fontWeight: "600",
          borderRadius: "8px",
          padding: "10px 20px",
          border: "none",
          flex: "1",
        }}
        declineButtonStyle={{
          background: "transparent",
          color: "rgba(255,255,255,0.7)",
          fontSize: "0.75rem",
          borderRadius: "8px",
          padding: "10px 15px",
          border: "1px solid rgba(255,255,255,0.2)",
          flex: "0.5",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <span style={{ fontSize: "0.9375rem", fontWeight: "bold", color: "#8c7851" }}>{t("title")}</span>
          <span style={{ fontSize: "0.8125rem" }}>
            {t("text")}
            <span
              onClick={() => setPrivacyOpen(true)}
              style={{ color: "#8c7851", cursor: "pointer", textDecoration: "underline", marginLeft: "5px" }}
            >
              {t("privacy")}
            </span>
          </span>
        </div>
      </CookieConsent>
      <Modal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} title={tf("privacy")}>
        <p>{tf("privacyIntro")}</p>
        <h3>{tf("privacyH1")}</h3>
        <p>{tf("privacyP1")}</p>
      </Modal>
    </>
  );
}
