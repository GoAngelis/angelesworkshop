import { getTranslations } from "next-intl/server";
import styles from "./AboutStudio.module.css";

export default async function AboutStudio() {
  const t = await getTranslations("Home");
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.contentWrapper}>
          <div className={styles.imageSide}>
            <div className={styles.imageFrame}>
              <img src="/labsection1.webp" alt={t("aboutImageAlt")} className={styles.image} loading="lazy" />
            </div>
          </div>
          <div className={styles.textSide}>
            <h2 className={styles.title}>{t("aboutTitle")}</h2>
            <div className={styles.underline}></div>
            <p className={styles.description}>{t("aboutText")}</p>
            <p className={styles.subtext}>{t("aboutSubtext")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
