"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  LANGUAGE_META,
  normalizeLanguage,
  translate,
  type LanguageCode,
  type TranslationKey,
} from "@/lib/i18n";

const STORAGE_KEY = "careernova_lang";

type LanguageContextValue = {
  lang: LanguageCode;
  setLang: (next: LanguageCode, persistRemote?: boolean) => void;
  t: (key: TranslationKey) => string;
  speechLocale: string;
  markSignedIn: (signedIn: boolean) => void;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  t: (key) => translate("en", key),
  speechLocale: "en-US",
  markSignedIn: () => {},
});

export function AccountLanguageSync() {
  const { isLoaded, isSignedIn } = useAuth();
  const { markSignedIn } = useLanguage();

  useEffect(() => {
    if (!isLoaded) return;
    markSignedIn(Boolean(isSignedIn));
  }, [isLoaded, isSignedIn, markSignedIn]);

  return null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>("en");
  const signedInRef = useRef(false);
  const fetchedRemoteRef = useRef(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const normalized = normalizeLanguage(saved);
        setLangState(normalized);
        document.documentElement.lang = normalized;
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const markSignedIn = useCallback((signedIn: boolean) => {
    signedInRef.current = signedIn;
    if (!signedIn || fetchedRemoteRef.current) return;
    fetchedRemoteRef.current = true;
    fetch("/api/account")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.preferences?.preferredLanguage) {
          const remoteLang = normalizeLanguage(d.preferences.preferredLanguage);
          setLangState(remoteLang);
          document.documentElement.lang = remoteLang;
          try {
            window.localStorage.setItem(STORAGE_KEY, remoteLang);
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const setLang = useCallback((next: LanguageCode, persistRemote = true) => {
    const normalized = normalizeLanguage(next);
    setLangState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
      document.documentElement.lang = normalized;
    } catch {}
    if (persistRemote && signedInRef.current) {
      fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredLanguage: normalized }),
      }).catch(() => {});
    }
  }, []);

  const t = useCallback((key: TranslationKey) => translate(lang, key), [lang]);
  const speechLocale = LANGUAGE_META[lang].speechLocale;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, speechLocale, markSignedIn }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
