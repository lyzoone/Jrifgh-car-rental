import SiteText from "../components/SiteText";

export default function CookiePolicyPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="cookie.kicker" /></span>
          <h2><SiteText id="cookie.title" /></h2>
          <p><SiteText id="cookie.intro" /></p>
        </div>

        <div className="benefit-list">
          <article className="benefit">
            <h3><SiteText id="cookie.h1" /></h3>
            <p>
              <SiteText id="cookie.p1" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cookie.h2" /></h3>
            <p>
              <SiteText id="cookie.p2" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cookie.h3" /></h3>
            <p>
              <SiteText id="cookie.p3" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cookie.h4" /></h3>
            <p>
              <SiteText id="cookie.p4" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cookie.h5" /></h3>
            <p>
              <SiteText id="cookie.p5" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cookie.h6" /></h3>
            <p>
              <SiteText id="cookie.p6" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cookie.h7" /></h3>
            <p>
              <SiteText id="cookie.p7" />
            </p>
          </article>
        </div>

        <p style={{ marginTop: "32px", color: "#66737b", fontSize: "13px", lineHeight: 1.8 }}>
          <SiteText id="cookie.important" />
        </p>
      </section>
    </main>
  );
}
