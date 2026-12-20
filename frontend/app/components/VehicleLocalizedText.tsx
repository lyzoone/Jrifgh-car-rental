"use client";

import { useLanguage } from "./LanguageProvider";

type VehicleValueKind = "category" | "transmission" | "fuel" | "availability" | "description";

const valueTranslations: Record<string, { fr: string; ar: string }> = {
  "economy": { fr: "Économique", ar: "اقتصادية" },
  "suv": { fr: "SUV", ar: "دفع رباعي" },
  "manual": { fr: "Manuelle", ar: "يدوي" },
  "automatic": { fr: "Automatique", ar: "أوتوماتيكي" },
  "diesel": { fr: "Diesel", ar: "ديزل" },
  "petrol": { fr: "Essence", ar: "بنزين" },
  "gasoline": { fr: "Essence", ar: "بنزين" },
  "hybrid": { fr: "Hybride", ar: "هجين" },
  "electric": { fr: "Électrique", ar: "كهربائي" },
  "available": { fr: "Disponible", ar: "متاحة" },
  "rented": { fr: "Louée", ar: "مؤجرة" },
  "maintenance": { fr: "En maintenance", ar: "قيد الصيانة" },
};

const knownDescriptions: Record<string, { fr: string; ar: string }> = {
  "the peugeot 208 2022 is a stylish and economical compact car, perfect for city driving and exploring morocco. its comfortable interior, efficient diesel engine and easy handling make it an excellent choice for couples, small families and business travelers.": {
    fr: "La Peugeot 208 2024 est une voiture compacte élégante et économique, idéale pour circuler en ville et découvrir le Maroc. Son intérieur confortable, son moteur diesel efficace et sa conduite facile en font un excellent choix pour les couples, les petites familles et les voyageurs d'affaires.",
    ar: "تُعد بيجو 208 موديل 2024 سيارة مدمجة أنيقة واقتصادية، مثالية للقيادة داخل المدن واستكشاف المغرب. وتوفر مقصورة مريحة ومحرك ديزل فعالاً وسهولة في القيادة، مما يجعلها خياراً ممتازاً للأزواج والعائلات الصغيرة والمسافرين بغرض العمل.",
  },
  "the peugeot 208 2024 is a stylish and economical compact car, perfect for city driving and exploring morocco. its comfortable interior, efficient diesel engine and easy handling make it an excellent choice for couples, small families and business travelers.": {
    fr: "La Peugeot 208 2024 est une voiture compacte élégante et économique, idéale pour circuler en ville et découvrir le Maroc. Son intérieur confortable, son moteur diesel efficace et sa conduite facile en font un excellent choix pour les couples, les petites familles et les voyageurs d'affaires.",
    ar: "تُعد بيجو 208 موديل 2024 سيارة مدمجة أنيقة واقتصادية، مثالية للقيادة داخل المدن واستكشاف المغرب. وتوفر مقصورة مريحة ومحرك ديزل فعالاً وسهولة في القيادة، مما يجعلها خياراً ممتازاً للأزواج والعائلات الصغيرة والمسافرين بغرض العمل.",
  },
};

export default function VehicleLocalizedText({
  value,
  kind,
}: {
  value: string | null | undefined;
  kind: VehicleValueKind;
}) {
  const { language } = useLanguage();
  if (!value) return null;
  if (language === "en") return <>{value}</>;

  if (kind === "description") {
    const translated = knownDescriptions[value.trim().toLowerCase()];
    return <>{translated?.[language] ?? value}</>;
  }

  const translated = valueTranslations[value.trim().toLowerCase()];
  return <>{translated?.[language] ?? value}</>;
}
