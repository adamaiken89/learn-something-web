import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enUS from "./locales/en-US.json";

const supported = ["en-US", "en-GB", "en-CA", "en-AU", "zh-TW"];

let detected = "en-US";
try {
  const stored = localStorage.getItem("coursereader-locale");
  detected =
    stored ??
    (supported.includes(navigator.language) ? navigator.language : "en-US");
} catch {
  /* ignore */
}

void i18n.use(initReactI18next).init({
  resources: {
    "en-US": { translation: enUS },
  },
  lng: detected,
  fallbackLng: {
    default: ["en-US"],
  },
  interpolation: {
    escapeValue: false,
  },
});

declare module "react-i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: {
      translation: typeof enUS;
    };
  }
}

export default i18n;
