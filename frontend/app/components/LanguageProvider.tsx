"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Language = "en" | "fr" | "ar";

const translations: Record<string, Record<Language, string>> = {
  "nav.home": { en: "Home", fr: "Accueil", ar: "الرئيسية" },
  "nav.howItWorks": { en: "How It Works", fr: "Comment ça marche", ar: "كيف تعمل الخدمة" },
  "nav.fleet": { en: "Our Fleet", fr: "Nos véhicules", ar: "أسطولنا" },
  "nav.whyUs": { en: "Why Choose Us", fr: "Pourquoi nous choisir", ar: "لماذا تختارنا" },
  "nav.testimonials": { en: "Testimonials", fr: "Témoignages", ar: "آراء العملاء" },
  "nav.admin": { en: "Admin Dashboard", fr: "Tableau de bord", ar: "لوحة الإدارة" },
  "nav.reviews": { en: "Reviews", fr: "Avis", ar: "التقييمات" },
  "nav.account": { en: "My Account", fr: "Mon compte", ar: "حسابي" },
  "nav.signIn": { en: "Sign In", fr: "Connexion", ar: "تسجيل الدخول" },
  "nav.signOut": { en: "Sign Out", fr: "Déconnexion", ar: "تسجيل الخروج" },
  "nav.signingOut": { en: "Signing Out...", fr: "Déconnexion...", ar: "جارٍ تسجيل الخروج..." },
  "nav.book": { en: "Book Now", fr: "Réserver", ar: "احجز الآن" },
  "language.label": { en: "Language", fr: "Langue", ar: "اللغة" },
  "footer.tagline": { en: "Reliable car rental for discovering Morocco at your own pace.", fr: "Une location de voiture fiable pour découvrir le Maroc à votre rythme.", ar: "تأجير سيارات موثوق لاكتشاف المغرب على راحتك." },
  "footer.about": { en: "About Us", fr: "À propos", ar: "من نحن" },
  "footer.faq": { en: "FAQ", fr: "FAQ", ar: "الأسئلة الشائعة" },
  "footer.terms": { en: "Terms and Conditions", fr: "Conditions générales", ar: "الشروط والأحكام" },
  "footer.privacy": { en: "Privacy Policy", fr: "Politique de confidentialité", ar: "سياسة الخصوصية" },
  "footer.cancellation": { en: "Cancellation and Refund Policy", fr: "Politique d’annulation et de remboursement", ar: "سياسة الإلغاء واسترداد الأموال" },
  "footer.cookies": { en: "Cookie Policy", fr: "Politique relative aux cookies", ar: "سياسة ملفات تعريف الارتباط" },
  "footer.rentalPolicies": { en: "Rental Requirements and Policies", fr: "Conditions et règles de location", ar: "متطلبات وسياسات التأجير" },
  "footer.contact": { en: "Contact Us", fr: "Contactez-nous", ar: "اتصل بنا" },
  "footer.copyright": { en: "© 2026 JRIFGH Car Rental. All rights reserved.", fr: "© 2026 JRIFGH Car Rental. Tous droits réservés.", ar: "© 2026 JRIFGH لتأجير السيارات. جميع الحقوق محفوظة." },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "jrifgh-language";

function detectBrowserLanguage(): Language {
  const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const preference of preferences) {
    const normalized = preference.toLowerCase();
    if (normalized.startsWith("ar")) return "ar";
    if (normalized.startsWith("fr")) return "fr";
    if (normalized.startsWith("en")) return "en";
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    let preferred: Language;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      preferred = saved === "en" || saved === "fr" || saved === "ar"
        ? saved
        : detectBrowserLanguage();
    } catch {
      preferred = detectBrowserLanguage();
    }
    setLanguageState(preferred);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const setLanguage = (nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLanguage);
    } catch {
      // The selected language still applies for this visit if storage is unavailable.
    }
  };

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key: string) => translations[key]?.[language] ?? translations[key]?.en ?? key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
