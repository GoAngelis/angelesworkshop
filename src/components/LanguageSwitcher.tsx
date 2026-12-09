"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

// Σημαίες ως SVG: τα emoji σημαιών δεν εμφανίζονται στα Windows
function FlagGR() {
  return (
    <svg viewBox="0 0 27 18" width="24" height="16" aria-hidden="true" style={{ display: "block", borderRadius: 2 }}>
      <rect width="27" height="18" fill="#0D5EAF" />
      {[1, 3, 5, 7].map((i) => (
        <rect key={i} y={i * 2} width="27" height="2" fill="#fff" />
      ))}
      <rect width="10" height="10" fill="#0D5EAF" />
      <rect x="4" width="2" height="10" fill="#fff" />
      <rect y="4" width="10" height="2" fill="#fff" />
    </svg>
  );
}

function FlagGB() {
  return (
    <svg viewBox="0 0 60 30" width="24" height="16" aria-hidden="true" preserveAspectRatio="none" style={{ display: "block", borderRadius: 2 }}>
      <clipPath id="gb-s">
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id="gb-t">
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath="url(#gb-s)">
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#gb-t)" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

const LANGS = [
  { code: "el", label: "Ελληνικά", Flag: FlagGR },
  { code: "en", label: "English", Flag: FlagGB },
] as const;

// Και οι δύο σημαίες: η τρέχουσα γλώσσα φωτεινή με χρυσή γραμμή, η άλλη αχνή
export default function LanguageSwitcher({ style }: { style?: React.CSSProperties }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const switchTo = (next: "el" | "en") => {
    if (next === locale) return;
    const query = Object.fromEntries(new URLSearchParams(window.location.search).entries());
    router.replace({ pathname, query }, { locale: next });
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, ...style }} role="group" aria-label="Language">
      {LANGS.map(({ code, label, Flag }) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            onClick={() => switchTo(code)}
            title={label}
            aria-label={label}
            aria-pressed={active}
            style={{
              background: "none",
              border: "none",
              padding: "3px 2px",
              cursor: active ? "default" : "pointer",
              opacity: active ? 1 : 0.45,
              borderBottom: `2px solid ${active ? "#9b844f" : "transparent"}`,
              transition: "opacity .2s",
            }}
            onMouseEnter={(e) => !active && (e.currentTarget.style.opacity = "0.85")}
            onMouseLeave={(e) => !active && (e.currentTarget.style.opacity = "0.45")}
          >
            <Flag />
          </button>
        );
      })}
    </div>
  );
}
