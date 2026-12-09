"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FaFacebookF, FaInstagram, FaRegEnvelope, FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";
import Modal from "@/components/Modal/Modal";
import styles from "./Footer.module.css";

type ModalKey = "terms" | "privacy" | "returns";

export default function Footer() {
  const t = useTranslations("Footer");
  const [activeModal, setActiveModal] = useState<ModalKey | null>(null);

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.column}>
          <div className={styles.logoWrapper}>
            <img src="/logo.png" alt="AngelesWorkshop Logo" style={{ width: "180px", height: "auto" }} className={styles.footerLogo} />
          </div>
          <p className={styles.description}>{t("description")}</p>
        </div>

        <div className={styles.column}>
          <h4>{t("info")}</h4>
          <ul className={styles.links}>
            {(["terms", "privacy", "returns"] as const).map((key) => (
              <li key={key}>
                <button onClick={() => setActiveModal(key)} className={styles.modalBtn}>
                  {t(key)}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.column}>
          <h4>{t("contact")}</h4>
          <ul className={styles.contactInfo}>
            <li>
              <a href="mailto:angelesworkshop.b2b@gmail.com" className={styles.emailLink}>
                <FaRegEnvelope size={18} className={styles.icon} />
                <span>angelesworkshop.b2b@gmail.com</span>
              </a>
            </li>
            <li>
              <div className={styles.emailLink}>
                <FaMapMarkerAlt size={18} className={styles.icon} />
                <span>{t("address")}</span>
              </div>
            </li>
            <li>
              <a href="tel:+306981077029" className={styles.emailLink}>
                <FaPhoneAlt size={18} className={styles.icon} />
                <span>+30 698 107 7029</span>
              </a>
            </li>
          </ul>

          <div className={styles.socials}>
            <a href="https://www.facebook.com/angelesworkshop.gr/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <FaFacebookF size={22} />
            </a>
            <a href="https://www.instagram.com/angelesworkshop.gr/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <FaInstagram size={24} />
            </a>
          </div>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={styles.bottomContent}>
          <p>© {new Date().getFullYear()} angelesworkshop.gr</p>
        </div>
      </div>

      <Modal isOpen={activeModal !== null} onClose={() => setActiveModal(null)} title={activeModal ? t(activeModal) : ""}>
        {activeModal === "terms" && (
          <div className={styles.modalContent}>
            <p>{t("termsIntro")}</p>
            <h3>{t("termsH1")}</h3>
            <p>{t("termsP1")}</p>
            <h3>{t("termsH2")}</h3>
            <p>{t("termsP2")}</p>
          </div>
        )}
        {activeModal === "privacy" && (
          <div className={styles.modalContent}>
            <p>{t("privacyIntro")}</p>
            <h3>{t("privacyH1")}</h3>
            <p>{t("privacyP1")}</p>
          </div>
        )}
        {activeModal === "returns" && (
          <div className={styles.modalContent}>
            <p>{t("returnsIntro")}</p>
            <h3>{t("returnsH1")}</h3>
            <p>{t("returnsP1")}</p>
            <p>{t("returnsP2")}</p>
          </div>
        )}
      </Modal>
    </footer>
  );
}
