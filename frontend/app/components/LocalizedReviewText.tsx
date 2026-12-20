"use client";

import { useLanguage } from "./LanguageProvider";

const sampleReviews = [
  {
    fr: "La réservation était simple et l’équipe a facilité la récupération de la voiture à Rabat. Une excellente façon de découvrir le Maroc.",
    ar: "كان الحجز سهلاً، وساعدنا الفريق على استلام السيارة في الرباط بكل يسر. إنها طريقة رائعة لاستكشاف المغرب.",
  },
  {
    fr: "Une communication efficace, une voiture propre et un retour sans difficulté. Je louerais volontiers à nouveau chez JRIFGH.",
    ar: "كان التواصل ممتازاً، والسيارة نظيفة، وإعادتها كانت سهلة. يسعدني استئجار سيارة من JRIFGH مرة أخرى.",
  },
  {
    fr: "La livraison à l’aéroport a rendu notre arrivée très agréable. Tout était clair et parfaitement organisé.",
    ar: "جعل توصيل السيارة إلى المطار وصولنا مريحاً وخالياً من التوتر. كانت جميع التفاصيل واضحة ومنظمة جيداً.",
  },
];

const locations: Record<string, { fr: string; ar: string }> = {
  "United Kingdom": { fr: "Royaume-Uni", ar: "المملكة المتحدة" },
  Morocco: { fr: "Maroc", ar: "المغرب" },
  France: { fr: "France", ar: "فرنسا" },
};

export default function LocalizedReviewText({
  quote,
  detail,
  sampleIndex,
}: {
  quote: string;
  detail: string;
  sampleIndex?: number;
}) {
  const { language } = useLanguage();
  const sample = sampleIndex === undefined ? undefined : sampleReviews[sampleIndex];

  const localizedQuote =
    language === "en" || !sample
      ? quote
      : sample[language];

  const localizedDetail =
    language === "en"
      ? detail
      : locations[detail]?.[language] ?? detail;

  return (
    <>
      <p>{localizedQuote}</p>
      <small>{localizedDetail}</small>
    </>
  );
}
