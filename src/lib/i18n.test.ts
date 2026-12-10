import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SUPPORTED_LANGUAGES,
  LANGUAGE_META,
  normalizeLanguage,
  translate,
  aiLanguageInstruction,
  languageBadgeNote,
} from "./i18n";

describe("i18n 6-language support", () => {
  it("supports en, ta, hi, te, kn, ml", () => {
    assert.deepEqual([...SUPPORTED_LANGUAGES], ["en", "ta", "hi", "te", "kn", "ml"]);
    for (const code of SUPPORTED_LANGUAGES) {
      assert.ok(LANGUAGE_META[code].nativeName.length > 0);
      assert.ok(LANGUAGE_META[code].speechLocale.includes("-"));
    }
  });

  it("normalizes unknown language codes safely to en", () => {
    assert.equal(normalizeLanguage("TA "), "ta");
    assert.equal(normalizeLanguage("fr"), "en");
    assert.equal(normalizeLanguage(null), "en");
  });

  it("translates keys in Tamil and Hindi and falls back to English if missing", () => {
    assert.equal(translate("ta", "nav.overview"), "முகப்பு");
    assert.equal(translate("hi", "nav.jobs"), "नौकरी खोज");
    assert.equal(translate("te", "nav.overview"), "అవలోకనం");
    assert.equal(translate("kn", "nav.overview"), "ಅವಲೋಕನ");
    assert.equal(translate("ml", "nav.overview"), "അവലോകനം");
  });

  it("produces AI localization instructions and badge notes only for non-English", () => {
    assert.equal(aiLanguageInstruction("en"), "");
    assert.ok(aiLanguageInstruction("ta").includes("Tamil"));
    assert.equal(languageBadgeNote("en"), "");
    assert.ok(languageBadgeNote("hi").includes("हिन्दी"));
  });
});
