import SiteText from "../components/SiteText";

export default function CancellationAndRefundPolicyPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker"><SiteText id="cancel.kicker" /></span>
          <h2><SiteText id="cancel.title" /></h2>
          <p><SiteText id="cancel.intro" /></p>
        </div>

        <div className="benefit-list">
          <article className="benefit">
            <h3><SiteText id="cancel.h1" /></h3>
            <p>
              <SiteText id="cancel.p1" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cancel.h2" /></h3>
            <p>
              <SiteText id="cancel.p2" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cancel.h3" /></h3>
            <p>
              <SiteText id="cancel.p3" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cancel.h4" /></h3>
            <p>
              <SiteText id="cancel.p4" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cancel.h5" /></h3>
            <p>
              <SiteText id="cancel.p5" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cancel.h6" /></h3>
            <p>
              <SiteText id="cancel.p6" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cancel.h7" /></h3>
            <p>
              <SiteText id="cancel.p7" />
            </p>
          </article>

          <article className="benefit">
            <h3><SiteText id="cancel.h8" /></h3>
            <p>
              <SiteText id="cancel.p8" />
            </p>
          </article>
        </div>

        <p style={{ marginTop: "32px", color: "#66737b", fontSize: "13px", lineHeight: 1.8 }}>
          <SiteText id="cancel.important" />
        </p>
      </section>
    </main>
  );
}
