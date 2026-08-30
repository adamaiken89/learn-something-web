import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en";
import zhHK from "./zh-HK";

export type UiLanguage = "en" | "zh-HK";

// Initialized at module load so useTranslation() is usable in every client
// component from the first render; the persisted language is applied by Providers.
i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    "zh-HK": { translation: zhHK },
  },
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function setLanguage(lng: UiLanguage) {
  if (i18next.language !== lng) void i18next.changeLanguage(lng);
}

export default i18next;
