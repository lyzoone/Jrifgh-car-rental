"use client";

const fleet = [
  { name: "Dacia Logan", type: "Comfort • 5 seats", price: "From €25", image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=900&q=85" },
  { name: "Dacia Duster", type: "SUV • 5 seats", price: "From €40", image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=900&q=85" },
  { name: "Peugeot 208", type: "Economy • 5 seats", price: "From €30", image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=85" },
];

const services = [
  { icon: "✈", title: "Airport delivery", text: "Meet your car at the airport and start your journey without delay." },
  { icon: "⌖", title: "Flexible locations", text: "Choose airport delivery or convenient office collection." },
  { icon: "♡", title: "Friendly support", text: "Our team is here to help make your Morocco trip easier." },
];

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#" aria-label="JRIFGH home">
          <span className="brand-mark">J</span>
          <span>JRIFGH<small>CAR RENTAL</small></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a className="active" href="#">Home</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#fleet">Our Fleet</a>
          <a href="#morocco">Discover Morocco</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="header-cta" href="#booking">Book a car <span>↗</span></a>
      </header>

      <section className="hero" id="booking">
        <div className="hero-photo" />
        <div className="hero-overlay" />
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="eyebrow light">YOUR JOURNEY STARTS HERE</span>
            <h1>Discover Morocco<br /><em>in comfort.</em></h1>
            <p>Find the right car for your journey. Explore Morocco at your own pace with simple, reliable car rental.</p>
            <div className="hero-points"><span>✓ Flexible pick-up</span><span>✓ Airport delivery</span></div>
          </div>
          <form className="booking-card" action="#fleet">
            <div className="booking-heading"><div><span className="eyebrow">PLAN YOUR TRIP</span><h2>Book your car</h2></div><span className="booking-icon">⌁</span></div>
            <label htmlFor="pickup">Pick-up location</label>
            <select id="pickup" name="pickup" defaultValue="Rabat"><option>Rabat</option><option>Temara</option><option>Casablanca</option><option>Marrakech</option><option>Fes</option><option>Agadir</option></select>
            <div className="form-grid">
              <div><label htmlFor="pickup-date">Pick-up date</label><input id="pickup-date" name="pickupDate" type="date" /></div>
              <div><label htmlFor="return-date">Return date</label><input id="return-date" name="returnDate" type="date" /></div>
            </div>
            <label htmlFor="delivery">Delivery option</label>
            <select id="delivery" name="delivery" defaultValue="Airport delivery"><option>Airport delivery</option><option>Office collection</option></select>
            <button className="search-button" type="submit">Explore available cars <span>→</span></button>
            <p className="form-note">No payment required to send an enquiry.</p>
          </form>
          <div className="hero-car-wrap">
            <img className="hero-car" src="https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=1300&q=90" alt="Car ready for a road trip in Morocco" />
            <span className="car-caption"><b>THE FREEDOM TO EXPLORE</b><small>Make every mile memorable</small></span>
          </div>
        </div>
        <div className="hero-bottom"><span>RABAT · TEMARA · MOROCCO</span><span>DRIVE YOUR WAY <b>↓</b></span></div>
      </section>

      <section className="trust-strip">
        <div><strong>01</strong><span>Easy booking<small>A simple way to get started</small></span></div>
        <div><strong>02</strong><span>Flexible pick-up<small>Airport or office collection</small></span></div>
        <div><strong>03</strong><span>Local assistance<small>Support when you need it</small></span></div>
      </section>

      <section className="section services-section" id="how-it-works">
        <div className="section-intro"><span className="eyebrow">A BETTER WAY TO TRAVEL</span><h2>Everything you need<br />for the <em>open road.</em></h2><p>From the first enquiry to the return journey, we make renting a car in Morocco straightforward.</p></div>
        <div className="service-grid">{services.map((service) => <article className="service-card" key={service.title}><span className="service-icon">{service.icon}</span><h3>{service.title}</h3><p>{service.text}</p><a href="#booking">Learn more <span>↗</span></a></article>)}</div>
      </section>

      <section className="fleet-section section" id="fleet">
        <div className="section-top"><div><span className="eyebrow">FIND YOUR RIDE</span><h2>Choose your <em>perfect car.</em></h2></div><a className="text-link" href="#booking">View all vehicles <span>→</span></a></div>
        <div className="fleet-grid">{fleet.map((car) => <article className="fleet-card" key={car.name}><div className="fleet-image"><img src={car.image} alt={car.name} loading="lazy" /></div><div className="fleet-info"><div><h3>{car.name}</h3><p>{car.type}</p></div><strong>{car.price}<small> / day</small></strong></div><a href="#booking" className="fleet-link">Enquire about this car <span>→</span></a></article>)}</div>
      </section>

      <section className="morocco-section" id="morocco">
        <div className="morocco-image" />
        <div className="morocco-content"><span className="eyebrow light">MADE FOR DISCOVERY</span><h2>One country.<br />A thousand <em>stories.</em></h2><p>From the Atlantic coast to the Atlas Mountains, Morocco is full of places worth discovering. Take the scenic route and make the journey your own.</p><a className="light-button" href="#booking">Start exploring <span>↗</span></a></div>
      </section>

      <section className="testimonial-section section">
        <span className="eyebrow">TRAVEL WITH CONFIDENCE</span><h2>Good journeys begin<br />with <em>good people.</em></h2>
        <div className="quote-card"><span className="quote-mark">“</span><p>We want every customer to feel welcome, informed, and ready to enjoy the road ahead. Your journey matters to us.</p><div className="quote-author"><span className="avatar">J</span><span><b>The JRIFGH team</b><small>Here to help you explore Morocco</small></span></div></div>
      </section>

      <section className="contact-band" id="contact"><div><span className="eyebrow light">READY WHEN YOU ARE</span><h2>Your Morocco journey<br />starts with a <em>hello.</em></h2></div><a href="mailto:contact@jrifgh.com" className="light-button">Contact our team <span>↗</span></a></section>

      <footer className="site-footer"><div className="footer-main"><a className="brand footer-brand" href="#"><span className="brand-mark">J</span><span>JRIFGH<small>CAR RENTAL</small></span></a><p>Discover Morocco at your own pace. Your journey, your way.</p><div className="footer-links"><a href="#how-it-works">How it works</a><a href="#fleet">Our fleet</a><a href="#morocco">Discover Morocco</a><a href="#contact">Contact</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} JRIFGH Car Rental. All rights reserved.</span><span>Rabat · Temara · Morocco</span></div></footer>
    </main>
  );
}
