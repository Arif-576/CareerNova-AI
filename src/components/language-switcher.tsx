"use client";

import { Globe } from "lucide-react";
import { LANGUAGE_META, SUPPORTED_LANGUAGES, type LanguageCode } from "@/lib/i18n";
import { useLanguage } from "@/components/language-provider";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useLanguage();
  const shortCode = lang.toUpperCase();

  return (
    <label
      className={`lang-switcher ${compact ? "compact" : ""}`}
      title={t("lang.label")}
    >
      <Globe size={14} color="var(--blue)" />
      {compact ? (
        <span className="lang-short-code" aria-hidden="true">
          {shortCode}
        </span>
      ) : null}
      <select
        aria-label={t("lang.label")}
        value={lang}
        onChange={(e) => setLang(e.target.value as LanguageCode)}
      >
        {SUPPORTED_LANGUAGES.map((code) => (
          <option key={code} value={code}>
            {LANGUAGE_META[code].nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
