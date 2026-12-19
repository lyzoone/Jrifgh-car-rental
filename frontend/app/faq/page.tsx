import SiteText from "../components/SiteText";
const questions = [
  {
    question: "<SiteText id="faq.q1" />",
    answer: "<SiteText id="faq.a1" />",
  },
  {
    question: "<SiteText id="faq.q2" />",
    answer: "<SiteText id="faq.a2" />",
  },
  {
    question: "<SiteText id="faq.q3" />",
    answer: "<SiteText id="faq.a3" />",
  },
  {
    question: "<SiteText id="faq.q4" />",
    answer: "<SiteText id="faq.a4" />",
  },
  {
    question: "<SiteText id="faq.q5" />",
    answer: "<SiteText id="faq.a5" />",
  },
  {
    question: "<SiteText id="faq.q6" />",
    answer: "<SiteText id="faq.a6" />",
  },
  {
    question: "<SiteText id="faq.q7" />",
    answer: "<SiteText id="faq.a7" />",
  },
  {
    question: "<SiteText id="faq.q8" />",
    answer: "<SiteText id="faq.a8" />",
  },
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
            <details className="benefit" key={item.question}>
              <summary style={{ cursor: "pointer", fontWeight: 700, color: "#123b46" }}>
                {item.question}
              </summary>
              <p style={{ margin: "12px 0 0", color: "#66737b", lineHeight: 1.8 }}>
                {item.answer}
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
