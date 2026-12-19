import SiteText from "../components/SiteText";
export default function AboutPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="about.kicker" /></span>
          <h2><SiteText id="about.title" /></h2>
          <p><SiteText id="about.intro" /></p>
        </div>

        <div className="why-layout">
          <div>
            <span className="kicker"><SiteText id="about.journey" /></span>
            <h2><SiteText id="about.heading" /></h2>
            <p>
              JRIFGH Car Rental helps visitors and local customers arrange
              transportation for their journeys in Morocco. Whether you are
              planning a city visit, a family trip, or a longer road journey,
              we want to help you find a vehicle that fits your plans.
            </p>
            <p>
              Our service is based around Rabat and Temara, with the option to
              arrange airport delivery or collect your vehicle from our office.
              You can explore our fleet and send us your rental request online.
            </p>
          </div>

          <div className="benefit-list">
            <article className="benefit">
              <span>01</span>
              <div>
                <h3><SiteText id="about.benefit1" /></h3>
                <p><SiteText id="about.benefit1d" /></p>
              </div>
            </article>
            <article className="benefit">
              <span>02</span>
              <div>
                <h3><SiteText id="about.benefit2" /></h3>
                <p><SiteText id="about.benefit2d" /></p>
              </div>
            </article>
            <article className="benefit">
              <span>03</span>
              <div>
                <h3><SiteText id="about.benefit3" /></h3>
                <p><SiteText id="about.benefit3d" /></p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="discover">
        <div>
          <span className="kicker light"><SiteText id="about.ready" /></span>
          <h2><SiteText id="about.start" /></h2>
          <p><SiteText id="about.cta" /></p>
          <div className="hero-actions">
            <a className="white-btn" href="/our-fleet"><SiteText id="about.explore" /> <span>→</span></a>
            <a className="outline-btn" href="/booking"><SiteText id="about.book" /></a>
          </div>
        </div>
      </section>
    </main>
  );
}
