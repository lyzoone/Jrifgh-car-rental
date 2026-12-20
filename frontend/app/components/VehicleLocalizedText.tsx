"use client";

import { useLanguage } from "./LanguageProvider";

type VehicleValueKind = "category" | "transmission" | "fuel" | "availability" | "description";

const valueTranslations: Record<string, { fr: string; ar: string }> = {
  economy: { fr: "Économique", ar: "اقتصادية" },
  suv: { fr: "SUV", ar: "دفع رباعي" },
  manual: { fr: "Manuelle", ar: "يدوي" },
  automatic: { fr: "Automatique", ar: "أوتوماتيكي" },
  diesel: { fr: "Diesel", ar: "ديزل" },
  petrol: { fr: "Essence", ar: "بنزين" },
  gasoline: { fr: "Essence", ar: "بنزين" },
  hybrid: { fr: "Hybride", ar: "هجين" },
  electric: { fr: "Électrique", ar: "كهربائي" },
  available: { fr: "Disponible", ar: "متاحة" },
  rented: { fr: "Louée", ar: "مؤجرة" },
  maintenance: { fr: "En maintenance", ar: "قيد الصيانة" },
};

const descriptionTranslations: Record<string, { fr: string; ar: string }> = {
  "peugeot|208": {
    fr: "La Peugeot 208 est une voiture compacte élégante et économique, idéale pour circuler en ville et découvrir le Maroc. Son intérieur confortable, son moteur diesel efficace et sa conduite facile en font un excellent choix pour les couples, les petites familles et les voyageurs d'affaires.",
    ar: "تُعد بيجو 208 سيارة مدمجة أنيقة واقتصادية، مثالية للقيادة داخل المدن واستكشاف المغرب. وتوفر مقصورة مريحة ومحرك ديزل فعالاً وسهولة في القيادة، مما يجعلها خياراً ممتازاً للأزواج والعائلات الصغيرة والمسافرين بغرض العمل.",
  },
  "renault|clio 5": {
    fr: "La Renault Clio 5 est une voiture compacte et facile à conduire, idéale pour les déplacements en ville et les trajets quotidiens au Maroc. Elle peut accueillir jusqu'à cinq passagers.",
    ar: "رينو كليو 5 سيارة مدمجة وسهلة القيادة، مناسبة للتنقل داخل المدن والرحلات اليومية في المغرب. وتتسع لما يصل إلى خمسة ركاب.",
  },
  "dacia|logan": {
    fr: "La Dacia Logan est une berline quatre portes pratique pouvant accueillir jusqu'à cinq passagers. Elle convient aussi bien aux déplacements quotidiens qu'aux longs trajets.",
    ar: "داسيا لوغان سيارة سيدان عملية بأربعة أبواب، تتسع لما يصل إلى خمسة ركاب. وهي مناسبة للتنقل اليومي والرحلات الطويلة.",
  },
  "dacia|sandero": {
    fr: "La Dacia Sandero est une voiture compacte et pratique pour circuler en ville et voyager entre les différentes destinations du Maroc. Elle peut accueillir jusqu'à cinq passagers.",
    ar: "داسيا سانديرو سيارة مدمجة وعملية للتنقل داخل المدن والسفر بين مختلف الوجهات في المغرب. وتتسع لما يصل إلى خمسة ركاب.",
  },
  "hyundai|tucson": {
    fr: "Le Hyundai Tucson est un SUV spacieux à transmission automatique, conçu pour des trajets confortables à travers le Maroc. Il peut accueillir jusqu'à cinq passagers.",
    ar: "هيونداي توسان سيارة رياضية متعددة الاستخدامات واسعة بناقل حركة أوتوماتيكي، توفر رحلات مريحة في مختلف أنحاء المغرب. وتتسع لما يصل إلى خمسة ركاب.",
  },
  "dacia|duster": {
    fr: "Le Dacia Duster est un SUV polyvalent et spacieux, adapté aux déplacements en ville comme aux voyages à travers le Maroc.",
    ar: "داسيا داستر سيارة رياضية متعددة الاستخدامات تجمع بين الرحابة والعملية، ومناسبة للتنقل داخل المدن والرحلات عبر المغرب.",
  },
};

export default function VehicleLocalizedText({
  value,
  kind,
  brand,
  model,
}: {
  value: string | null | undefined;
  kind: VehicleValueKind;
  brand?: string | null;
  model?: string | null;
}) {
  const { language } = useLanguage();
  if (!value) return null;
  if (language === "en") return <>{value}</>;

  if (kind === "description") {
    const vehicleKey = `${(brand ?? "").trim().toLowerCase()}|${(model ?? "").trim().toLowerCase()}`;
    const translatedDescription = descriptionTranslations[vehicleKey];
    if (translatedDescription) return <>{translatedDescription[language]}</>;

    const normalized = value.trim().toLowerCase();
    if (normalized.includes("peugeot 208")) return <>{descriptionTranslations["peugeot|208"][language]}</>;
    return <>{value}</>;
  }

  const translated = valueTranslations[value.trim().toLowerCase()];
  return <>{translated?.[language] ?? value}</>;
}
