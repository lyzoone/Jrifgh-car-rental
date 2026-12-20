import SiteText from "../components/SiteText";

export default function TermsAndConditionsPage() {
  const sections = [
      { heading: "terms.h1", body: "terms.p1" },
      { heading: "terms.h2", body: "terms.p2" },
      { heading: "terms.h3", body: "terms.p3" },
      { heading: "terms.h4", body: "terms.p4" },
      { heading: "terms.h5", body: "terms.p5" },
      { heading: "terms.h6", body: "terms.p6" },
      { heading: "terms.h7", body: "terms.p7" },
      { heading: "terms.h8", body: "terms.p8" },
      { heading: "terms.h9", body: "terms.p9" }
  ];

  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="terms.kicker" /></span>
          <h2><SiteText id="terms.title" /></h2>
          <p><SiteText id="terms.intro" /></p>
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
          <SiteText id="terms.important" />
        </p>
      </section>
    </main>
  );
}
