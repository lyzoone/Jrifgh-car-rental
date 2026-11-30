"use client";

const cars = [
  { name: "Dacia Logan", category: "Comfort", seats: "5 seats", price: "€25", image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=900&q=85" },
  { name: "Dacia Duster", category: "SUV", seats: "5 seats", price: "€40", image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=900&q=85" },
  { name: "Peugeot 208", category: "Economy", seats: "5 seats", price: "€30", image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=85" },
  { name: "Renault Clio 5", category: "Economy", seats: "5 seats", price: "€28", image: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=900&q=85" },
  { name: "Hyundai Tucson", category: "SUV", seats: "5 seats", price: "€50", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=900&q=85" },
  { name: "Dacia Sandero", category: "Comfort", seats: "5 seats", price: "€25", image: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900&q=85" },
];

const benefits = [
  ["01", "Unbeatable pricing", "Clear, competitive rates with no surprises."],
  ["02", "Friendly local support", "Our team is here before, during and after your rental."],
  ["03", "Flexible pick-up", "Choose airport delivery or collect from our office."],
];

const reviews = [
  ["“", "The booking was simple and the team made collecting the car in Rabat easy. A great way to explore Morocco.", "Sarah M.", "United Kingdom"],
  ["“", "Helpful communication, a clean car and a smooth return. I would happily rent with JRIFGH again.", "Youssef A.", "Morocco"],
  ["“", "Airport delivery made our arrival stress-free. Everything was clear and well organised.", "Emma R.", "France"],
];

export default function Home() {
  return (
    <main>
      <header className="topbar">
        <a className="logo" href="#"><span className="logo-symbol">J</span><span>JRIFGH<small>CAR RENTAL</small></span></a>
        <nav><a href="#">Home</a><a href="#how">How It Works</a><a href="#fleet">Rental Details</a><a href="#why">Why Choose Us</a><a href="#reviews">Testimonials</a></nav>
        <a className="login-link" href="#contact">Contact</a>
        <a className="nav-button" href="#booking">Book Now</a>
      </header>

      <section className="hero">
        <div className="hero-shape shape-one" /><div className="hero-shape shape-two" />
        <div className="hero-copy">
          <span className="kicker">RENT. EXPLORE. EXPERIENCE.</span>
          <h1>YOUR JOURNEY.<br /><span>YOUR MOROCCO.</span></h1>
          <p>Discover Morocco with the freedom of your own car. Choose the right vehicle, pick your location and enjoy the road.</p>
          <div className="hero-actions"><a className="primary-btn" href="#booking">Book Now</a><a className="outline-btn" href="#fleet">See All Cars</a></div>
        </div>
        <div className="hero-visual">
          <div className="hero-car-panel"><img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1400&q=90" alt="Modern car ready for a journey" /></div>
          <span className="hero-stamp">DRIVE MOROCCO<br /><b>YOUR WAY</b></span>
        </div>
      </section>

      <section className="booking-wrap" id="booking">
        <form className="booking-bar" action="#fleet">
          <div className="booking-field"><label htmlFor="pickup-location">PICK-UP LOCATION</label><select id="pickup-location" defaultValue="Rabat"><option>Rabat</option><option>Temara</option><option>Casablanca</option><option>Marrakech</option><option>Agadir</option><option>Fes</option></select></div>
          <div className="booking-field"><label htmlFor="pickup-date">PICK-UP DATE</label><input id="pickup-date" type="date" /></div>
          <div className="booking-field"><label htmlFor="pickup-time">TIME</label><input id="pickup-time" type="time" /></div>
          <div className="booking-field"><label htmlFor="drop-location">DROP-OFF LOCATION</label><select id="drop-location" defaultValue="Rabat"><option>Rabat</option><option>Temara</option><option>Casablanca</option><option>Marrakech</option><option>Agadir</option><option>Fes</option></select></div>
          <div className="booking-field"><label htmlFor="return-date">RETURN DATE</label><input id="return-date" type="date" /></div>
          <div className="booking-field"><label htmlFor="return-time">TIME</label><input id="return-time" type="time" /></div>
          <button type="submit">SEARCH <span>→</span></button>
        </form>
      </section>

      <section className="why section" id="why">
        <div className="section-heading"><span className="kicker">THE JRIFGH DIFFERENCE</span><h2>Why Choose Us?</h2><p>We take care of the details so you can focus on enjoying the journey.</p></div>
        <div className="why-layout">
          <div className="why-photo"><img src="https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=1100&q=90" alt="Car prepared for a road trip" /><span className="photo-label">READY FOR THE ROAD</span></div>
          <div className="benefit-list">{benefits.map(([number,title,description])=><article className="benefit" key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}</div>
        </div>
      </section>

      <section className="fleet section" id="fleet">
        <div className="section-heading"><span className="kicker">FIND YOUR PERFECT RIDE</span><h2>Our Exclusive Collection</h2><p>Choose a car that fits your plans, your comfort and your budget.</p></div>
        <div className="fleet-tabs"><span className="selected">All Cars</span><span>Economy</span><span>Comfort</span><span>SUV</span></div>
        <div className="car-grid">{cars.map((car)=><article className="car-card" key={car.name}><div className="car-image"><img src={car.image} alt={car.name} loading="lazy" /></div><div className="car-meta"><span>{car.category}</span><span>{car.seats}</span></div><div className="car-title-row"><h3>{car.name}</h3><strong>{car.price}<small> / day</small></strong></div><a href="#booking" className="car-book">Enquire now <span>→</span></a></article>)}</div>
        <a href="#booking" className="view-fleet">View All Vehicles <span>→</span></a>
      </section>

      <section className="reviews section" id="reviews">
        <div className="section-heading"><span className="kicker">CUSTOMER STORIES</span><h2>What Our Happy Customers Say</h2><p>Good service makes every journey better.</p></div>
        <div className="review-grid">{reviews.map(([mark,quote,name,place])=><article className="review-card" key={name}><span className="quote-mark">{mark}</span><div className="stars">★★★★★</div><p>{quote}</p><div className="review-person"><span className="person-avatar">{name.charAt(0)}</span><span><b>{name}</b><small>{place}</small></span></div></article>)}</div>
      </section>

      <section className="discover" id="how"><div><span className="kicker light">MADE FOR DISCOVERY</span><h2>Discover Morocco.<br /><em>Make it yours.</em></h2><p>From the Atlantic coast to the Atlas Mountains, take the scenic route and make every mile memorable.</p><a className="white-btn" href="#booking">Start Your Journey <span>→</span></a></div></section>

      <footer className="footer" id="contact"><div className="footer-main"><a className="logo footer-logo" href="#"><span className="logo-symbol">J</span><span>JRIFGH<small>CAR RENTAL</small></span></a><p>Reliable car rental for discovering Morocco at your own pace.</p><div className="footer-nav"><a href="#how">How It Works</a><a href="#fleet">Our Fleet</a><a href="#why">Why Choose Us</a><a href="#contact">Contact</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} JRIFGH Car Rental. All rights reserved.</span><span>Rabat · Temara · Morocco</span></div></footer>
    </main>
  );
}
