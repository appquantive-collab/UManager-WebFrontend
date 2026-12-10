import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "../locales/en.json";
import hi from "../locales/hi.json";
import hiLatn from "../locales/hi-Latn.json";
import pa from "../locales/pa.json";
import gu from "../locales/gu.json";
import ar from "../locales/ar.json";
import { readBrandStorage } from "./brand-storage";

export const supportedLanguages = [
  { code: "en", label: "English" },
  { code: "hi-Latn", label: "Hinglish" },
  { code: "hi", label: "हिन्दी" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "gu", label: "ગુજરાતી" },
  { code: "ar", label: "العربية" },
] as const;

export type SupportedLanguageCode = (typeof supportedLanguages)[number]["code"];

/**
 * Languages people can pick. Punjabi, Gujarati and Arabic are wired in but stay
 * hidden until their translations are in; add them here to switch them on.
 */
const READY: ReadonlySet<string> = new Set(["en", "hi-Latn", "hi"]);
export const pickerLanguages = supportedLanguages.filter((l) => READY.has(l.code));

/** A language the site may run in: a hidden (untranslated) one, or anything unknown, is English. */
export function usableLanguage(code: unknown): SupportedLanguageCode {
  return typeof code === "string" && READY.has(code) && isSupportedLanguage(code) ? code : "en";
}

const LANGUAGE_CODES = supportedLanguages.map((lang) => lang.code) as SupportedLanguageCode[];

export function isSupportedLanguage(value: unknown): value is SupportedLanguageCode {
  return typeof value === "string" && (LANGUAGE_CODES as string[]).includes(value);
}

let savedLanguage: string | undefined;
try {
  const value = readBrandStorage(localStorage, "voicemunshi.language");
  if (isSupportedLanguage(value) && READY.has(value)) savedLanguage = value;
} catch { /* Browser storage may be unavailable. */ }

/** A language was picked on an earlier visit (else the first-visit splash starts in Hinglish). */
export const languageWasChosen = savedLanguage !== undefined;

export function currentLanguage(): SupportedLanguageCode {
  const resolved = i18n.resolvedLanguage;
  return supportedLanguages.find((lang) => lang.code === resolved)?.code ?? "en";
}

/** Languages written right to left. */
export function isRtl(language: string = currentLanguage()): boolean {
  return language === "ar";
}

/** Locale for dates and numbers (Indian digit grouping; Arabic keeps Western digits). */
const INTL_LOCALE: Record<SupportedLanguageCode, string> = {
  en: "en-IN",
  "hi-Latn": "en-IN",
  hi: "hi-IN",
  pa: "pa-IN",
  gu: "gu-IN",
  ar: "ar-u-nu-latn",
};

export function intlLocale(language: string = currentLanguage()): string {
  return isSupportedLanguage(language) ? INTL_LOCALE[language] : "en-IN";
}

/** BCP-47 tag for speech recognition and synthesis in the browser. */
const SPEECH_LOCALE: Record<SupportedLanguageCode, string> = {
  en: "en-IN",
  "hi-Latn": "hi-IN",
  hi: "hi-IN",
  pa: "pa-IN",
  gu: "gu-IN",
  ar: "ar-SA",
};

export function speechLocale(language: string = currentLanguage()): string {
  return isSupportedLanguage(language) ? SPEECH_LOCALE[language] : "en-IN";
}

/** Google Sign-In button language (Hinglish readers get the Hindi button). */
export function googleLocale(language: string = currentLanguage()): string {
  if (language === "hi-Latn") return "hi";
  return isSupportedLanguage(language) ? language : "en";
}

/** The language a piece of text is written in, from its script; null for Roman letters. */
export function scriptLanguage(text: string): "hi" | "pa" | "gu" | "ar" | null {
  if (/[ऀ-ॿ]/.test(text)) return "hi";
  if (/[਀-੿]/.test(text)) return "pa";
  if (/[઀-૿]/.test(text)) return "gu";
  if (/[؀-ۿݐ-ݿ]/.test(text)) return "ar";
  return null;
}

// Keeps <html lang dir> in step so the browser picks the right script shaping,
// voices and reading direction (Arabic is laid out right to left).
i18n.on("languageChanged", (lng) => {
  // Saved choice, browser language or account profile asking for a hidden
  // language (e.g. Arabic before its translation is in): run in English.
  if (usableLanguage(lng) !== lng) {
    void i18n.changeLanguage(usableLanguage(lng));
    return;
  }
  if (typeof document === "undefined") return;
  document.documentElement.lang = lng;
  document.documentElement.dir = isRtl(lng) ? "rtl" : "ltr";
});

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      "hi-Latn": { translation: hiLatn },
      pa: { translation: pa },
      gu: { translation: gu },
      ar: { translation: ar },
    },
    lng: savedLanguage,
    fallbackLng: "en",
    // Only languages people can pick: the browser's language list never picks a hidden one.
    supportedLngs: pickerLanguages.map((l) => l.code),
    nonExplicitSupportedLngs: false,
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "voicemunshi.language",
      caches: ["localStorage"],
    },
  });

export default i18n;
