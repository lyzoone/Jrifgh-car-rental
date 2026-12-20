"use client";

import { useLanguage } from "./LanguageProvider";

type Props = {
  tagline: string;
  headline: string;
  description: string;
};

const defaultTranslations = {
  tagline: {
    fr: "LOUEZ. EXPLOREZ. VIVEZ.",
    ar: "استأجر. استكشف. عش التجربة.",
  },
  headline: {
    fr: "VOTRE VOYAGE. VOTRE MAROC.",
    ar: "رحلتك. مغربك.",
  },
  description: {
    fr: "Découvrez le Maroc en toute liberté avec votre propre voiture. Choisissez le véhicule qui vous convient, sélectionnez votre lieu de prise en charge et profitez de la route.",
    ar: "اكتشف المغرب بحرية بسيارتك الخاصة. اختر السيارة المناسبة، وحدد موقع الاستلام، واستمتع بالطريق.",
  },
};

export default function LocalizedHeroCopy({ tagline, headline, description }: Props) {
  const { language } = useLanguage();

  // The homepage hero copy is translated by selected language, regardless
  // of punctuation or edits in the database-provided English source text.
  const localizedTagline = language === "en" ? tagline : defaultTranslations.tagline[language];
  const localizedHeadline = language === "en" ? headline : defaultTranslations.headline[language];
  const localizedDescription = language === "en" ? description : defaultTranslations.description[language];
  const headlineParts = localizedHeadline.split(". ");

  return (
    <>
      <span className="kicker">{localizedTagline}</span>
      <h1>{headlineParts.length > 1 ? <>{headlineParts[0]}.<br /><span>{headlineParts.slice(1).join(". ")}</span></> : localizedHeadline}</h1>
      <p>{localizedDescription}</p>
    </>
  );
}
