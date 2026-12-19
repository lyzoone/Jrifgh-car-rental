import { Suspense } from "react";
import VehicleImage from "./components/VehicleImage";
import { getVehicleFallbackImages, getVehicles, type Vehicle } from "../lib/vehicles";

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

type PublicReview = {
  id: string;
  rating: number;
  comment: string;
  customer_name: string;
  vehicle_name: string;
  created_at: string;
};

async function getApprovedReviews(): Promise<PublicReview[]> {
  const configuredUrl = process.env.JRIFGH_API_URL || "http://127.0.0.1:8000";
  const apiBaseUrl = configuredUrl.endsWith("/") ? configuredUrl.slice(0, -1) : configuredUrl;

  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/reviews/public`, {
      cache: "no-store",
    });

    if (!response.ok) return [];
    return await response.json();
  } catch {
    return [];
  }
}

type HomepageHeroContent = { tagline: string; headline: string; description: string };

const defaultHeroContent: HomepageHeroContent = {
  tagline: "RENT. EXPLORE. EXPERIENCE.",
  headline: "YOUR JOURNEY. YOUR MOROCCO.",
  description: "Discover Morocco with the freedom of your own car. Choose the right vehicle, pick your location and enjoy the road.",
};

async function getHomepageHeroContent(): Promise<HomepageHeroContent> {
  const configuredUrl = process.env.JRIFGH_API_URL || "http://127.0.0.1:8000";
  const apiBaseUrl = configuredUrl.endsWith("/") ? configuredUrl.slice(0, -1) : configuredUrl;
  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/vehicles/homepage-content`, { cache: "no-store" });
    if (!response.ok) return defaultHeroContent;
    return { ...defaultHeroContent, ...await response.json() };
  } catch { return defaultHeroContent; }
}

type HeroImage = {
  image_url: string;
  alt_text: string | null;
  display_order: number;
};

async function getHomepageHeroImage(): Promise<HeroImage | null> {
  const configuredUrl = process.env.JRIFGH_API_URL || "http://127.0.0.1:8000";
  const apiBaseUrl = configuredUrl.endsWith("/") ? configuredUrl.slice(0, -1) : configuredUrl;
  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/vehicles/hero-images`, {
      cache: "no-store",
    });
    if (!response.ok) return null;
    const images: HeroImage[] = await response.json();
    return images.sort((a, b) => a.display_order - b.display_order)[0] ?? null;
  } catch {
    return null;
  }
}

async function HomepageHeroVisual() {
  const heroImage = await getHomepageHeroImage();

  return (
    <div className="hero-visual">
      <div className="hero-car-panel"><img src={heroImage?.image_url ?? "/vehicles/dacia-duster-morocco.jpg"} alt={heroImage?.alt_text || "JRIFGH vehicle ready for a journey through Morocco"} /></div>
      <span className="hero-stamp">DRIVE MOROCCO<br /><b>YOUR WAY</b></span>
    </div>
  );
}

async function HomepageHeroCopy() {
  const heroContent = await getHomepageHeroContent();
  const headlineParts = heroContent.headline.split(". ");
  return (
    <div className="hero-copy">
      <span className="kicker">{heroContent.tagline}</span>
      <h1>{headlineParts.length > 1 ? <>{headlineParts[0]}.<br /><span>{headlineParts.slice(1).join(". ")}</span></> : heroContent.headline}</h1>
      <p>{heroContent.description}</p>
      <div className="hero-actions"><a className="primary-btn" href="/booking">Book Now</a><a className="outline-btn" href="#fleet">See All Cars</a></div>
    </div>
  );
}

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="hero-shape shape-one" /><div className="hero-shape shape-two" />
        <Suspense fallback={<div className="hero-copy"><span className="kicker">{defaultHeroContent.tagline}</span><h1>YOUR JOURNEY.<br /><span>YOUR MOROCCO.</span></h1><p>{defaultHeroContent.description}</p><div className="hero-actions"><a className="primary-btn" href="/booking">Book Now</a><a className="outline-btn" href="#fleet">See All Cars</a></div></div>}>
          <HomepageHeroCopy />
        </Suspense>
        <Suspense fallback={<div className="hero-visual"><div className="hero-car-panel"><img src="/vehicles/dacia-duster-morocco.jpg" alt="JRIFGH vehicle ready for a journey through Morocco" /></div><span className="hero-stamp">DRIVE MOROCCO<br /><b>YOUR WAY</b></span></div>}>
          <HomepageHeroVisual />
        </Suspense>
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
          <div className="why-photo"><img src="/vehicles/morocco-coast.jpg" alt="Moroccan Atlantic coast and coastal scenery" /><span className="photo-label">READY FOR THE ROAD</span></div>
          <div className="benefit-list">{benefits.map(([number,title,description])=><article className="benefit" key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></article>)}</div>
        </div>
      </section>

      <section className="fleet section" id="fleet">
        <div className="section-heading"><span className="kicker">FIND YOUR PERFECT RIDE</span><h2>Our Exclusive Collection</h2><p>Choose a car that fits your plans, your comfort and your budget.</p></div>
        <Suspense fallback={<p>Loading our vehicles...</p>}><HomeFleetVehicles /></Suspense>
        <a href="/our-fleet" className="view-fleet">View All Vehicles <span>→</span></a>
      </section>

      <Suspense fallback={<section className="reviews section"><p>Loading customer reviews...</p></section>}>
        <CustomerReviews />
      </Suspense>

      <section className="discover" id="how"><div><span className="kicker light">MADE FOR DISCOVERY</span><h2>Discover Morocco.<br /><em>Make it yours.</em></h2><p>From the Atlantic coast to the Atlas Mountains, take the scenic route and make every mile memorable.</p><a className="white-btn" href="#booking">Start Your Journey <span>→</span></a></div></section>
    </main>
  );
}



async function CustomerReviews() {
  const approvedReviews = await getApprovedReviews();

  return (
    <section className="reviews section" id="reviews">
      <div className="section-heading"><span className="kicker">CUSTOMER STORIES</span><h2>What Our Happy Customers Say</h2><p>Good service makes every journey better.</p></div>
      <div className="review-grid">
        {[
          ...approvedReviews.map((review) => ({
            id: review.id,
            quote: review.comment,
            name: review.customer_name,
            detail: review.vehicle_name,
            rating: review.rating,
          })),
          ...reviews.map(([, quote, name, place], index) => ({
            id: `sample-${index}`,
            quote,
            name,
            detail: place,
            rating: 5,
          })),
        ].slice(0, 6).map((review) => (
          <article className="review-card" key={review.id}>
            <span className="quote-mark">“</span>
            <div className="stars" aria-label={`${review.rating} out of 5 stars`}>
              {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
            </div>
            <p>{review.quote}</p>
            <div className="review-person">
              <span className="person-avatar">{review.name.charAt(0)}</span>
              <span><b>{review.name}</b><small>{review.detail}</small></span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

async function HomeFleetVehicles() {
  let vehicles: Vehicle[];

  try {
    vehicles = await getVehicles();
  } catch {
    return <p role="alert">We couldn’t load our vehicles right now. Please try again shortly.</p>;
  }

  if (vehicles.length === 0) {
    return <p>Our vehicles are being added to the fleet. Please check back soon.</p>;
  }

  return (
    <div className="car-grid">
      {vehicles.map((vehicle) => {
        const photo = vehicle.photos?.find((item) => item.is_primary) ?? vehicle.photos?.[0];
        const fallback = getVehicleFallbackImages(vehicle)[0];

        return (
          <article className="car-card" key={vehicle.id}>
            {photo || fallback ? (
              <VehicleImage
                className="car-image"
                src={photo?.image_url ?? fallback}
                fallbackSrc={fallback}
                alt={photo?.alt_text || vehicle.name}
                style={{ width: "100%", objectFit: "cover" }}
              />
            ) : (
              <div className="car-image">PHOTO COMING SOON</div>
            )}
            <div className="car-meta">
              <span>{vehicle.category}</span>
              <span>{vehicle.transmission}</span>
            </div>
            <div className="car-title-row">
              <h3><a href={`/vehicle/${vehicle.id}`}>{vehicle.name}</a></h3>
            </div>
            <div className="car-book">
              <span>{vehicle.daily_rate} MAD / day</span>
              <a href={`/vehicle/${vehicle.id}`}>View Details →</a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
