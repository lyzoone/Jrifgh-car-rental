"use client";

import { useLanguage } from "./LanguageProvider";

export default function FleetPageCopy({ variant }: { variant: "intro" | "loading" | "discover" | "error" | "empty" | "photo" | "details" | "perDay" }) {
  const { t } = useLanguage();

  if (variant === "intro") return (
    <div className="section-heading">
      <span className="kicker">{t("fleet.kicker")}</span>
      <h2>{t("fleet.title")}</h2>
      <p>{t("fleet.intro")}</p>
    </div>
  );
  if (variant === "discover") return (
    <>
      <span className="kicker light">{t("fleet.discoverKicker")}</span>
      <h2>{t("fleet.discoverTitle")}</h2>
      <p>{t("fleet.discoverText")}</p>
      <a className="white-btn" href="/booking">{t("fleet.plan")} <span>→</span></a>
    </>
  );
  const key = {
    loading: "fleet.loading", error: "fleet.loadError", empty: "fleet.empty",
    photo: "fleet.photoSoon", details: "fleet.viewDetails", perDay: "fleet.perDay",
  }[variant];
  return <>{t(key)}</>;
}
