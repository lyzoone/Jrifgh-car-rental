export default function ContactPage() {
  return (
    <main className="contact-page">
      <section className="contact-hero">
        <span className="kicker">CONTACT JRIFGH</span>
        <h1>We're here to <em>help.</em></h1>
        <p>Have a question about renting a car in Morocco? Send our team a message and tell us how we can help.</p>
      </section>
      <section className="contact-section">
        <aside className="contact-info">
          <span className="kicker">GET IN TOUCH</span>
          <h2>Let's make your trip easier.</h2>
          <p className="contact-intro">JRIFGH serves customers around Rabat and Temara, Morocco.</p>
          <div className="contact-info-card"><span className="contact-info-icon" aria-hidden="true">⌖</span><div><h3>Service area</h3><p>Rabat &amp; Temara, Morocco</p></div></div>
          <div className="contact-info-card"><span className="contact-info-icon" aria-hidden="true">↗</span><div><h3>Pickup options</h3><p>Office collection or arranged airport delivery.</p></div></div>
          <div className="contact-help"><h3>Planning a rental?</h3><p>Explore our vehicles or start a booking request.</p><a href="/our-fleet">View our fleet <span>→</span></a></div>
        </aside>
        <section className="contact-form-card" aria-labelledby="contact-form-title">
          <span className="kicker">SEND AN ENQUIRY</span>
          <h2 id="contact-form-title">How can we help you?</h2>
          <p>Fill in the details below and include your question in the message.</p>
          <form><div className="contact-form-grid">
            <label>Full name<input type="text" name="name" placeholder="Your full name" autoComplete="name" required /></label>
            <label>Email address<input type="email" name="email" placeholder="you@example.com" autoComplete="email" required /></label>
            <label>Phone number <span>Optional</span><input type="tel" name="phone" placeholder="Your phone number" autoComplete="tel" /></label>
            <label>Subject<select name="subject" defaultValue="" required><option value="" disabled>Choose a subject</option><option value="rental-enquiry">Rental enquiry</option><option value="vehicle-information">Vehicle information</option><option value="existing-request">Existing reservation request</option><option value="other">Other</option></select></label>
            <label className="contact-message-field">Message<textarea name="message" rows={5} placeholder="Write your message here..." required /></label>
          </div><button className="contact-submit" type="button" disabled>Send message</button><p className="contact-form-note">Message submission will be activated when the website backend is connected.</p></form>
        </section>
      </section>
    </main>
  );
}