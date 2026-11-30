export default function Header() {
  return (
    <header className="topbar">
      <a className="logo" href="/">
        <span className="logo-symbol">J</span>
        <span>
          JRIFGH
          <small>CAR RENTAL</small>
        </span>
      </a>

      <nav aria-label="Main navigation">
        <a href="/">Home</a>
        <a href="/how-it-works">How It Works</a>
        <a href="/#fleet">Rental Details</a>
        <a href="/#why">Why Choose Us</a>
        <a href="/#reviews">Testimonials</a>
      </nav>

      <a className="login-link" href="/#contact">Contact</a>
      <a className="nav-button" href="/#booking">Book Now</a>
    </header>
  );
}
