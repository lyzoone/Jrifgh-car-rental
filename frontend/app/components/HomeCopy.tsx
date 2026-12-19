"use client";

import { useLanguage } from "./LanguageProvider";

type CopyId = "bookNow" | "seeCars" | "bookingPickup" | "bookingDate" | "time" | "drop" | "returnDate" | "search" | "whyKicker" | "whyTitle" | "whyIntro" | "benefit1" | "benefit1Text" | "benefit2" | "benefit2Text" | "benefit3" | "benefit3Text" | "ready" | "fleetKicker" | "fleetTitle" | "fleetIntro" | "loadingVehicles" | "loadError" | "empty" | "photo" | "viewDetails" | "viewAll" | "perDay" | "reviewLoading" | "reviewKicker" | "reviewTitle" | "reviewIntro" | "discoverKicker" | "discoverTitle" | "discoverText" | "start" | "fleetError";

const keys: Record<CopyId, string> = {
  bookNow: "home.bookNow",
  seeCars: "home.seeCars",
  bookingPickup: "home.bookingPickup",
  bookingDate: "home.bookingDate",
  time: "home.time",
  drop: "home.drop",
  returnDate: "home.returnDate",
  search: "home.search",
  whyKicker: "home.whyKicker",
  whyTitle: "home.whyTitle",
  whyIntro: "home.whyIntro",
  benefit1: "home.benefit1",
  benefit1Text: "home.benefit1Text",
  benefit2: "home.benefit2",
  benefit2Text: "home.benefit2Text",
  benefit3: "home.benefit3",
  benefit3Text: "home.benefit3Text",
  ready: "home.ready",
  fleetKicker: "home.fleetKicker",
  fleetTitle: "home.fleetTitle",
  fleetIntro: "home.fleetIntro",
  loadingVehicles: "home.loadingVehicles",
  loadError: "home.loadError",
  empty: "home.empty",
  photo: "home.photo",
  viewDetails: "home.viewDetails",
  viewAll: "home.viewAll",
  perDay: "home.perDay",
  reviewLoading: "home.reviewLoading",
  reviewKicker: "home.reviewKicker",
  reviewTitle: "home.reviewTitle",
  reviewIntro: "home.reviewIntro",
  discoverKicker: "home.discoverKicker",
  discoverTitle: "home.discoverTitle",
  discoverText: "home.discoverText",
  start: "home.start",
  fleetError: "home.fleetError",
};

export default function HomeCopy({ id }: { id: CopyId }) {
  const { t } = useLanguage();
  return <>{t(keys[id])}</>;
}
