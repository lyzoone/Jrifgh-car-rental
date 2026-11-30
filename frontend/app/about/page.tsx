export default function AboutPage() {
  return (
    <main>
      <section className="section">
        <div className="section-heading">
          <span className="kicker">GET TO KNOW JRIFGH</span>
          <h2>About Us</h2>
          <p>Local car rental to help you discover Morocco with confidence and flexibility.</p>
        </div>

        <div className="why-layout">
          <div>
            <span className="kicker">YOUR JOURNEY, YOUR WAY</span>
            <h2>Making it easier to explore Morocco.</h2>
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
                <h3>Convenient locations</h3>
                <p>Choose office collection or ask about vehicle delivery at the airport.</p>
              </div>
            </article>
            <article className="benefit">
              <span>02</span>
              <div>
                <h3>Vehicle choices</h3>
                <p>Explore our range of vehicles and choose an option for your trip.</p>
              </div>
            </article>
            <article className="benefit">
              <span>03</span>
              <div>
                <h3>Personal assistance</h3>
                <p>Send us your rental details and our team can follow up about your request.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="discover">
        <div>
          <span className="kicker light">READY TO EXPLORE MOROCCO?</span>
          <h2>Start planning<br /><em>your next journey.</em></h2>
          <p>Browse our vehicles or send a rental request to get started.</p>
          <div className="hero-actions">
            <a className="white-btn" href="/our-fleet">Explore Our Fleet <span>→</span></a>
            <a className="outline-btn" href="/booking">Book Now</a>
          </div>
        </div>
      </section>
    </main>
  );
}
