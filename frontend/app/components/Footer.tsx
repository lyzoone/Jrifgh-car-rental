"use client";

import { useLanguage } from "./LanguageProvider";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="footer" id="contact">
      <div className="footer-main">
        <a className="logo footer-logo" href="/">
          <span className="logo-symbol">J</span>
          <span>
            JRIFGH
            <small>CAR RENTAL</small>
          </span>
        </a>

        <p>{t("footer.tagline")}</p>

        <div className="footer-nav">
          <a href="/about">{t("footer.about")}</a>
          <a href="/faq">{t("footer.faq")}</a>
          <a href="/terms-and-conditions">{t("footer.terms")}</a>
          <a href="/privacy-policy">{t("footer.privacy")}</a>
          <a href="/cancellation-and-refund-policy">{t("footer.cancellation")}</a>
          <a href="/cookie-policy">{t("footer.cookies")}</a>
          <a href="/rental-requirements-and-policies">{t("footer.rentalPolicies")}</a>
          <a href="/how-it-works">{t("nav.howItWorks")}</a>
          <a href="/our-fleet">{t("nav.fleet")}</a>
          <a href="/#why">{t("nav.whyUs")}</a>
          <a href="/contact">{t("footer.contact")}</a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>{t("footer.copyright")}</span>
        <span>Rabat · Temara · Morocco</span>
      </div>
    </footer>
  );
}
