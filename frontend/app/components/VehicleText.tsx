"use client";

import { useLanguage } from "./LanguageProvider";

type Key = "loading" | "errorTitle" | "errorText" | "notFound" | "notFoundText" | "back" | "details" | "year" | "transmission" | "fuel" | "seats" | "luggage" | "availability" | "book" | "perDay";

const keys: Record<Key, string> = {
  loading: "vehicle.loading", errorTitle: "vehicle.errorTitle", errorText: "vehicle.errorText",
  notFound: "vehicle.notFound", notFoundText: "vehicle.notFoundText", back: "vehicle.back",
  details: "vehicle.details", year: "vehicle.year", transmission: "vehicle.transmission",
  fuel: "vehicle.fuel", seats: "vehicle.seats", luggage: "vehicle.luggage",
  availability: "vehicle.availability", book: "vehicle.book", perDay: "vehicle.perDay",
};

export default function VehicleText({ id }: { id: Key }) {
  const { t } = useLanguage();
  return <>{t(keys[id])}</>;
}
