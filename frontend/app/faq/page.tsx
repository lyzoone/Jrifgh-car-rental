import SiteText from "../components/SiteText";
const questions = [
  { question: "faq.q1", answer: "faq.a1" },
  { question: "faq.q2", answer: "faq.a2" },
  { question: "faq.q3", answer: "faq.a3" },
  { question: "faq.q4", answer: "faq.a4" },
  { question: "faq.q5", answer: "faq.a5" },
  { question: "faq.q6", answer: "faq.a6" },
  { question: "faq.q7", answer: "faq.a7" },
  { question: "faq.q8", answer: "faq.a8" }
];

export default function FAQPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="faq.kicker" /></span>
          <h2><SiteText id="faq.title" /></h2>
          <p><SiteText id="faq.intro" /></p>
        </div>

        <div className="benefit-list">
          {questions.map((item, index) => (
            <details className="benefit" key=<SiteText id={item.question} />>
              <summary style={{ cursor: "pointer", fontWeight: 700, color: "#123b46" }}>
                {item.question}
              </summary>
              <p style={{ margin: "12px 0 0", color: "#66737b", lineHeight: 1.8 }}>
                <SiteText id={item.answer} />
              </p>
            </details>
          ))}
        </div>

        <div style={{ textAlign: "center", marginTop: "48px" }}>
          <h3><SiteText id="faq.still" /></h3>
          <p><SiteText id="faq.contactText" /></p>
          <a className="primary-btn" href="/contact"><SiteText id="faq.contact" /></a>
        </div>
      </section>
    </main>
  );
}
