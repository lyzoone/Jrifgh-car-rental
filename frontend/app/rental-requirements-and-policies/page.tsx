import SiteText from "../components/SiteText";

export default function RentalRequirementsPage() {
  const sections = [
    { heading: "requirements.h1", body: "requirements.p1" },
    { heading: "requirements.h2", body: "requirements.p2" },
    { heading: "requirements.h3", body: "requirements.p3" },
    { heading: "requirements.h4", body: "requirements.p4" },
    { heading: "requirements.h5", body: "requirements.p5" },
    { heading: "requirements.h6", body: "requirements.p6" },
    { heading: "requirements.h7", body: "requirements.p7" },
    { heading: "requirements.h8", body: "requirements.p8" },
    { heading: "requirements.h9", body: "requirements.p9" },
    { heading: "requirements.h10", body: "requirements.p10" }
  ];

  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="requirements.kicker" /></span>
          <h2><SiteText id="requirements.title" /></h2>
          <p><SiteText id="requirements.intro" /></p>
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
          <SiteText id="requirements.important" />
        </p>
      </section>
    </main>
  );
}
