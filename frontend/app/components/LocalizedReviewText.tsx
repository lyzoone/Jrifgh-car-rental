"use client";

import { useLanguage } from "./LanguageProvider";

const knownReviews = [
  {
    en: "The booking was simple and the team made collecting the car in Rabat easy. A great way to explore Morocco.",
    fr: "La réservation était simple et l’équipe a facilité la récupération de la voiture à Rabat. Une excellente façon de découvrir le Maroc.",
    ar: "كان الحجز سهلاً، وساعدنا الفريق على استلام السيارة في الرباط بكل يسر. إنها طريقة رائعة لاستكشاف المغرب.",
  },
  {
    en: "Helpful communication, a clean car and a smooth return. I would happily rent with JRIFGH again.",
    fr: "Une communication efficace, une voiture propre et un retour sans difficulté. Je louerais volontiers à nouveau chez JRIFGH.",
    ar: "كان التواصل ممتازاً، والسيارة نظيفة، وإعادتها كانت سهلة. يسعدني استئجار سيارة من JRIFGH مرة أخرى.",
  },
  {
    en: "Airport delivery made our arrival stress-free. Everything was clear and well organised.",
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
}: {
  quote: string;
  detail: string;
  sampleIndex?: number;
}) {
  const { language } = useLanguage();
  const normalize = (value: string) =>
    value
      .normalize("NFKD")
      .toLocaleLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/\s+/g, " ");
  const normalizedQuote = normalize(quote);
  const known = knownReviews.find((review) => {
    const normalizedEnglish = normalize(review.en);
    return (
      normalizedQuote === normalizedEnglish ||
      normalizedQuote.includes(normalizedEnglish) ||
      normalizedEnglish.includes(normalizedQuote)
    );
  });

  const localizedQuote =
    language === "en" || !known
      ? quote
      : known[language];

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
