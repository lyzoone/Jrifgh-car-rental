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

const defaults = {
  tagline: "RENT. EXPLORE. EXPERIENCE.",
  headline: "YOUR JOURNEY. YOUR MOROCCO.",
  description: "Discover Morocco with the freedom of your own car. Choose the right vehicle, pick your location and enjoy the road.",
};

function translatedText(text: string, key: keyof typeof defaults, language: "en" | "fr" | "ar") {
  if (text.trim() !== defaults[key]) return text;
  return language === "en" ? text : defaultTranslations[key][language];
}

export default function LocalizedHeroCopy({ tagline, headline, description }: Props) {
  const { language } = useLanguage();
  const localizedTagline = translatedText(tagline, "tagline", language);
  const localizedHeadline = translatedText(headline, "headline", language);
  const localizedDescription = translatedText(description, "description", language);
  const headlineParts = localizedHeadline.split(". ");

  return (
    <div className="hero-copy">
      <span className="kicker">{localizedTagline}</span>
      <h1>{headlineParts.length > 1 ? <>{headlineParts[0]}.<br /><span>{headlineParts.slice(1).join(". ")}</span></> : localizedHeadline}</h1>
      <p>{localizedDescription}</p>
    </div>
  );
}
