import SiteText from "../components/SiteText";

export default function PrivacyPolicyPage() {
  const sections = [
      { heading: "privacy.h1", body: "privacy.p1" },
      { heading: "privacy.h2", body: "privacy.p2" },
      { heading: "privacy.h3", body: "privacy.p3" },
      { heading: "privacy.h4", body: "privacy.p4" },
      { heading: "privacy.h5", body: "privacy.p5" },
      { heading: "privacy.h6", body: "privacy.p6" },
      { heading: "privacy.h7", body: "privacy.p7" },
      { heading: "privacy.h8", body: "privacy.p8" },
      { heading: "privacy.h9", body: "privacy.p9" },
      { heading: "privacy.h10", body: "privacy.p10" }
  ];

  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="privacy.kicker" /></span>
          <h2><SiteText id="privacy.title" /></h2>
          <p><SiteText id="privacy.intro" /></p>
        </div>
        <div className="benefit-list">
          {sections.map((section) => (
            <article className="benefit" key={section.heading}>
              <h3><SiteText id={section.heading} /></h3>
              <p><SiteText id={section.body} /></p>
            </article>
          ))}
        </div>
        <p style={{ marginTop: "32px", color: "#66737b", fontSize: "13px", lineHeight: 1.8 }}>
          <SiteText id="privacy.important" />
        </p>
      </section>
    </main>
  );
}
