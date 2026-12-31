import { LANGUAGES } from "./data/translations.js";

export const LANGUAGE_STORAGE_KEY = "language";

let currentLanguage = null;

export function toDevanagari(value) {
  return String(value).replace(/\d/g, (digit) => "०१२३४५६७८९"[Number(digit)]);
}

export function formatDigits(value, language = getLanguage()) {
  return language === "ne" ? toDevanagari(value) : String(value);
}

export function getLanguage() {
  if (currentLanguage) return currentLanguage;
  try {
    const saved = globalThis.localStorage?.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === "ne" || saved === "en") {
      currentLanguage = saved;
      return saved;
    }
  } catch {}
  const browserLanguage = globalThis.navigator?.language || "";
  currentLanguage = browserLanguage.toLowerCase().startsWith("ne")
    ? "ne"
    : "en";
  return currentLanguage;
}

export function setLanguage(language, documentRef = globalThis.document) {
  if (language !== "ne" && language !== "en") return;
  currentLanguage = language;
  try {
    globalThis.localStorage?.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {}
  if (documentRef?.documentElement) {
    documentRef.documentElement.lang = language;
    documentRef.documentElement.dataset.language = language;
  }
  if (documentRef) {
    documentRef.title = LANGUAGES[language].title;
  }
  if (globalThis.window?.dispatchEvent) {
    globalThis.window.dispatchEvent(
      new CustomEvent("languagechange", {
        detail: { language },
      }),
    );
  }
}

export function setupLanguageToggle(documentRef = globalThis.document) {
  const button = documentRef?.getElementById("language-toggle");
  const applyButton = () => {
    if (!button) return;
    const language = getLanguage();
    button.setAttribute(
      "aria-label",
      language === "ne" ? "अङ्ग्रेजी भाषामा बदल्नुहोस्" : "Switch to Nepali",
    );
    button.setAttribute(
      "title",
      language === "ne" ? "Switch to English" : "नेपालीमा बदल्नुहोस्",
    );
    button.setAttribute("aria-pressed", language === "en" ? "true" : "false");
  };

  applyButton();
  if (button) {
    button.addEventListener("click", () => {
      setLanguage(getLanguage() === "ne" ? "en" : "ne", documentRef);
      applyButton();
    });
  }

  const language = getLanguage();
  if (documentRef?.documentElement) {
    documentRef.documentElement.lang = language;
    documentRef.documentElement.dataset.language = language;
  }
  if (documentRef) documentRef.title = LANGUAGES[language].title;

  if (globalThis.window) {
    globalThis.window.addEventListener("languagechange", applyButton);
  }
}

export function formatClock(value, language = getLanguage()) {
  let formatted = formatDigits(value, language);
  if (language === "ne") {
    formatted = formatted.replace(/\bAM\b/g, "पूर्वाह्न").replace(/\bPM\b/g, "अपराह्न");
  }
  return formatted;
}
