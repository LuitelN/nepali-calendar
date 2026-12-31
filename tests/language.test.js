import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDigits,
  getLanguage,
  setLanguage,
  toDevanagari,
} from "../js/language.js";
import {
  LANGUAGES,
  LOCALIZED_MONTHS,
  LOCALIZED_WEEKDAYS,
} from "../js/data/translations.js";

test("Devanagari digits convert digits but preserve punctuation", () => {
  assert.equal(toDevanagari("2083 / 12:34"), "२०८३ / १२:३४");
  assert.equal(formatDigits("2083", "ne"), "२०८३");
  assert.equal(formatDigits("2083", "en"), "2083");
});

test("both languages have month and weekday translations", () => {
  assert.equal(LOCALIZED_MONTHS[0].ne, "बैशाख");
  assert.equal(LOCALIZED_MONTHS[0].en, "Baisakh");
  assert.equal(LOCALIZED_WEEKDAYS.ne[0].full, "आइतबार");
  assert.equal(LOCALIZED_WEEKDAYS.ne[0].short, "आइत");
  assert.equal(LOCALIZED_WEEKDAYS.en[0].full, "Sunday");
  assert.equal(LOCALIZED_WEEKDAYS.en[0].short, "Sun");
});

test("Nepali browser language is used as the default", () => {
  globalThis.localStorage = {
    getItem() {
      return null;
    },
    setItem() {},
  };
  Object.defineProperty(globalThis, "navigator", {
    value: { language: "ne-NP" },
    configurable: true,
  });
  const originalDocument = globalThis.document;
  globalThis.document = {
    documentElement: { lang: "", dataset: {} },
    title: "",
  };
  const originalWindow = globalThis.window;
  globalThis.window = { dispatchEvent() {} };

  assert.equal(getLanguage(), "ne");
  setLanguage("en", globalThis.document);
  assert.equal(globalThis.document.documentElement.lang, "en");
  assert.equal(globalThis.document.title, LANGUAGES.en.title);

  globalThis.document = originalDocument;
  globalThis.window = originalWindow;
});
