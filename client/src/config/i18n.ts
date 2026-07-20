import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// Import translation files
import enTranslation from "./locales/en.json";
import viTranslation from "./locales/vi.json";

// Configure i18n
i18n.use(initReactI18next).init({
  resources: {
    en: {
      translation: enTranslation, // English translations
    },
    vi: {
      translation: viTranslation, // Vietnamese translations
    },
  },
  lng: "vi", // Default language
  fallbackLng: "vi", // Fallback language if the current language doesn't have a translation
  interpolation: {
    escapeValue: false, // React already escapes values
  },
});

export default i18n;
