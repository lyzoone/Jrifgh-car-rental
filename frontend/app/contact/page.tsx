"use client";
import SiteText from "../components/SiteText";
import { useLanguage } from "../components/LanguageProvider";
export default function ContactPage() {
  const { t } = useLanguage();
  return (
    <main className="contact-page">
      <section className="contact-hero">
        <span className="kicker"><SiteText id="contact.kicker" /></span>
        <h1><SiteText id="contact.title" /></h1>
        <p><SiteText id="contact.intro" /></p>
      </section>
      <section className="contact-section">
        <aside className="contact-info">
          <span className="kicker"><SiteText id="contact.getInTouch" /></span>
          <h2><SiteText id="contact.subtitle" /></h2>
          <p className="contact-intro"><SiteText id="contact.areaIntro" /></p>
          <div className="contact-info-card"><span className="contact-info-icon" aria-hidden="true">⌖</span><div><h3><SiteText id="contact.serviceArea" /></h3><p>Rabat &amp; Temara, Morocco</p></div></div>
          <div className="contact-info-card"><span className="contact-info-icon" aria-hidden="true">↗</span><div><h3><SiteText id="contact.pickup" /></h3><p><SiteText id="contact.pickupText" /></p></div></div>
          <div className="contact-help"><h3><SiteText id="contact.planning" /></h3><p><SiteText id="contact.explore" /></p><a href="/our-fleet"><SiteText id="contact.viewFleet" /> <span>→</span></a></div>
        </aside>
        <section className="contact-form-card" aria-labelledby="contact-form-title">
          <span className="kicker"><SiteText id="contact.send" /></span>
          <h2 id="contact-form-title"><SiteText id="contact.help" /></h2>
          <p><SiteText id="contact.formIntro" /></p>
          <form><div className="contact-form-grid">
            <label><SiteText id="contact.fullName" /><input type="text" name="name" placeholder={t("contact.namePlaceholder")} autoComplete="name" required /></label>
            <label><SiteText id="contact.email" /><input type="email" name="email" placeholder="you@example.com" autoComplete="email" required /></label>
            <label><SiteText id="contact.phone" /> <span><SiteText id="contact.optional" /></span><input type="tel" name="phone" placeholder={t("contact.phonePlaceholder")} autoComplete="tel" /></label>
            <label><SiteText id="contact.subject" /><select name="subject" defaultValue="" required><option value="" disabled><SiteText id="contact.choose" /></option><option value="rental-enquiry"><SiteText id="contact.rental" /></option><option value="vehicle-information"><SiteText id="contact.vehicle" /></option><option value="existing-request"><SiteText id="contact.existing" /></option><option value="other"><SiteText id="contact.other" /></option></select></label>
            <label className="contact-message-field"><SiteText id="contact.message" /><textarea name="message" rows={5} placeholder={t("contact.messagePlaceholder")} required /></label>
          </div><button className="contact-submit" type="button" disabled><SiteText id="contact.send" /></button><p className="contact-form-note"><SiteText id="contact.disabled" /></p></form>
        </section>
      </section>
    </main>
  );
}