export default function ContactPage() {
  return (
    <main>
      <section className="contact-hero">
        <span className="kicker">WE'RE HERE TO HELP</span>
        <h1>Let's plan your <em>journey.</em></h1>
        <p>Questions about a vehicle, a rental request, or collecting your car in Morocco? Get in touch with the JRIFGH team.</p>
      </section>

      <section className="contact-section">
        <div className="contact-details">
          <span className="kicker">CONTACT JRIFGH</span>
          <h2>How can we help?</h2>
          <p className="contact-intro">Our service is based around Rabat and Temara. Contact details and office hours will be published here once confirmed.</p>

          <article className="contact-detail">
            <span className="contact-icon" aria-hidden="true">⌖</span>
            <div>
              <h3>Our service area</h3>
              <p>Rabat – Temara, Morocco</p>
              <small>Ask our team about office collection and airport delivery.</small>
            </div>
          </article>

          <article className="contact-detail">
            <span className="contact-icon" aria-hidden="true">✉</span>
            <div>
              <h3>Email</h3>
              <p>Official email address coming soon</p>
            </div>
          </article>

          <article className="contact-detail">
            <span className="contact-icon" aria-hidden="true">☎</span>
            <div>
              <h3>Phone</h3>
              <p>Official phone number coming soon</p>
            </div>
          </article>

          <article className="contact-detail">
            <span className="contact-icon" aria-hidden="true">◷</span>
            <div>
              <h3>Business hours</h3>
              <p>Hours will be confirmed by JRIFGH</p>
            </div>
          </article>
        </div>

        <div className="contact-form-card">
          <span className="kicker">SEND US A MESSAGE</span>
          <h2>Tell us what you need.</h2>
          <p>Complete the form and our team will be able to help with your enquiry.</p>

          <form>
            <div className="contact-form-grid">
              <label>
                Full name
                <input type="text" name="name" placeholder="Your full name" autoComplete="name" required />
              </label>
              <label>
                Email address
                <input type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
              </label>
              <label>
                Phone number <span>(optional)</span>
                <input type="tel" name="phone" placeholder="Your phone number" autoComplete="tel" />
              </label>
              <label>
                Subject
                <select name="subject" defaultValue="" required>
                  <option value="" disabled>Select a subject</option>
                  <option value="rental-enquiry">Rental enquiry</option>
                  <option value="vehicle-information">Vehicle information</option>
                  <option value="existing-request">Existing rental request</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className="contact-message-field">
                Message
                <textarea name="message" rows={5} placeholder="How can we help you?" required />
              </label>
            </div>
            <button className="contact-submit" type="button" disabled>Send Message</button>
            <p className="contact-form-note">Online message submission will be enabled when the website backend is connected.</p>
          </form>
        </div>
      </section>

      <section className="contact-bottom">
        <div>
          <span className="kicker light">READY TO GET STARTED?</span>
          <h2>Find the right car for your trip.</h2>
          <p>Explore the JRIFGH fleet or send us your rental request.</p>
        </div>
        <div className="hero-actions">
          <a className="white-btn" href="/our-fleet">Explore Our Fleet <span>→</span></a>
          <a className="outline-btn" href="/booking">Book Now</a>
        </div>
      </section>
    </main>
  );
}
