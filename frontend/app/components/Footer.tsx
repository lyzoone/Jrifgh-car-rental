export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer-main">
        <a className="logo footer-logo" href="/">
          <span className="logo-symbol">J</span>
          <span>
            JRIFGH
            <small>CAR RENTAL</small>
          </span>
        </a>

        <p>Reliable car rental for discovering Morocco at your own pace.</p>

        <div className="footer-nav">
          <a href="/about">About Us</a>
          <a href="/faq">FAQ</a>
          <a href="/terms-and-conditions">Terms and Conditions</a>
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/cancellation-and-refund-policy">Cancellation and Refund Policy</a>
          <a href="/cookie-policy">Cookie Policy</a>
          <a href="/rental-requirements-and-policies">Rental Requirements and Policies</a>
          <a href="/how-it-works">How It Works</a>
          <a href="/our-fleet">Our Fleet</a>
          <a href="/#why">Why Choose Us</a>
          <a href="/contact">Contact Us</a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 JRIFGH Car Rental. All rights reserved.</span>
        <span>Rabat · Temara · Morocco</span>
      </div>
    </footer>
  );
}
