import { Truck, ShieldCheck, Paintbrush, Clock } from "lucide-react";
import { getTranslations } from "next-intl/server";
import styles from "./Features.module.css";

export default async function Features() {
  const t = await getTranslations("Home");
  const features = [
    { icon: <Paintbrush size={32} strokeWidth={1.2} />, title: t("f1Title"), description: t("f1Text") },
    { icon: <ShieldCheck size={32} strokeWidth={1.2} />, title: t("f2Title"), description: t("f2Text") },
    { icon: <Truck size={32} strokeWidth={1.2} />, title: t("f3Title"), description: t("f3Text") },
    { icon: <Clock size={32} strokeWidth={1.2} />, title: t("f4Title"), description: t("f4Text") },
  ];
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.grid}>
          {features.map((f) => (
            <div key={f.title} className={styles.featureCard}>
              <div className={styles.iconWrapper}>{f.icon}</div>
              <h3 className={styles.featureTitle}>{f.title}</h3>
              <p className={styles.featureDesc}>{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
