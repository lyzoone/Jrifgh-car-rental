import SiteText from "../components/SiteText";
export default function HowItWorksPage() {
  const steps = [
    { number: "01", title: "how.step1", description: "how.step1d" },
    { number: "02", title: "how.step2", description: "how.step2d" },
    { number: "03", title: "how.step3", description: "how.step3d" },
    { number: "04", title: "how.step4", description: "how.step4d" },
  ];

  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="how.kicker" /></span>
          <h2><SiteText id="how.title" /></h2>
          <p><SiteText id="how.intro" /></p>
        </div>

        <div className="why-layout">
          <div>
            <span className="kicker"><SiteText id="how.startHere" /></span>
            <h2><SiteText id="how.heading" /></h2>
            <p>
              Tell us where and when you need a vehicle, choose the car that suits
              your journey, and send us your request. You can arrange collection
              at our office or request airport delivery.
            </p>
            <div className="hero-actions">
              <a className="primary-btn" href="/#booking"><SiteText id="how.start" /></a>
              <a className="outline-btn" href="/#fleet"><SiteText id="how.fleet" /></a>
            </div>
          </div>

          <div className="benefit-list">
            {steps.map((step) => (
              <article className="benefit" key={step.number}>
                <span>{step.number}</span>
                <div>
                  <h3><SiteText id={step.title} /></h3>
                  <p><SiteText id={step.description} /></p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="discover">
        <div>
          <span className="kicker light"><SiteText id="how.ready" /></span>
          <h2><SiteText id="how.discover" /></h2>
          <p><SiteText id="how.discoverText" /></p>
          <a className="white-btn" href="/#booking"><SiteText id="home.start" /> <span>→</span></a>
        </div>
      </section>
    </main>
  );
}
