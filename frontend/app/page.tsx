import { Suspense } from "react";
import VehicleImage from "./components/VehicleImage";
import HomeCopy from "./components/HomeCopy";
import LocalizedHeroCopy from "./components/LocalizedHeroCopy";
import LocalizedReviewText from "./components/LocalizedReviewText";
import { getVehicleFallbackImages, getVehicles, type Vehicle } from "../lib/vehicles";

const benefits = ["01", "02", "03"];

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
  return (
    <div className="hero-copy">
      <LocalizedHeroCopy tagline={heroContent.tagline} headline={heroContent.headline} description={heroContent.description} />
      <div className="hero-actions"><a className="primary-btn" href="/booking"><HomeCopy id="bookNow" /></a><a className="outline-btn" href="#fleet"><HomeCopy id="seeCars" /></a></div>
    </div>
  );
}

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="hero-shape shape-one" /><div className="hero-shape shape-two" />
        <Suspense fallback={<div className="hero-copy"><LocalizedHeroCopy tagline={defaultHeroContent.tagline} headline={defaultHeroContent.headline} description={defaultHeroContent.description} /><div className="hero-actions"><a className="primary-btn" href="/booking"><HomeCopy id="bookNow" /></a><a className="outline-btn" href="#fleet"><HomeCopy id="seeCars" /></a></div></div>}>
          <HomepageHeroCopy />
        </Suspense>
        <Suspense fallback={<div className="hero-visual"><div className="hero-car-panel"><img src="/vehicles/dacia-duster-morocco.jpg" alt="JRIFGH vehicle ready for a journey through Morocco" /></div><span className="hero-stamp">DRIVE MOROCCO<br /><b>YOUR WAY</b></span></div>}>
          <HomepageHeroVisual />
        </Suspense>
      </section>

      <section className="booking-wrap" id="booking">
        <form className="booking-bar" action="#fleet">
          <div className="booking-field"><label htmlFor="pickup-location"><HomeCopy id="bookingPickup" /></label><select id="pickup-location" defaultValue="Rabat"><option>Rabat</option><option>Temara</option><option>Casablanca</option><option>Marrakech</option><option>Agadir</option><option>Fes</option></select></div>
          <div className="booking-field"><label htmlFor="pickup-date"><HomeCopy id="bookingDate" /></label><input id="pickup-date" type="date" /></div>
          <div className="booking-field"><label htmlFor="pickup-time"><HomeCopy id="time" /></label><input id="pickup-time" type="time" /></div>
          <div className="booking-field"><label htmlFor="drop-location"><HomeCopy id="drop" /></label><select id="drop-location" defaultValue="Rabat"><option>Rabat</option><option>Temara</option><option>Casablanca</option><option>Marrakech</option><option>Agadir</option><option>Fes</option></select></div>
          <div className="booking-field"><label htmlFor="return-date"><HomeCopy id="returnDate" /></label><input id="return-date" type="date" /></div>
          <div className="booking-field"><label htmlFor="return-time"><HomeCopy id="time" /></label><input id="return-time" type="time" /></div>
          <button type="submit"><HomeCopy id="search" /> <span>→</span></button>
        </form>
      </section>

      <section className="why section" id="why">
        <div className="section-heading"><span className="kicker"><HomeCopy id="whyKicker" /></span><h2><HomeCopy id="whyTitle" /></h2><p><HomeCopy id="whyIntro" /></p></div>
        <div className="why-layout">
          <div className="why-photo"><img src="/vehicles/morocco-coast.jpg" alt="Moroccan Atlantic coast and coastal scenery" /><span className="photo-label"><HomeCopy id="ready" /></span></div>
          <div className="benefit-list">{benefits.map((number, index)=><article className="benefit" key={number}><span>{number}</span><div><h3><HomeCopy id={index === 0 ? "benefit1" : index === 1 ? "benefit2" : "benefit3"} /></h3><p><HomeCopy id={index === 0 ? "benefit1Text" : index === 1 ? "benefit2Text" : "benefit3Text"} /></p></div></article>)}</div>
        </div>
      </section>

      <section className="fleet section" id="fleet">
        <div className="section-heading"><span className="kicker"><HomeCopy id="fleetKicker" /></span><h2><HomeCopy id="fleetTitle" /></h2><p><HomeCopy id="fleetIntro" /></p></div>
        <Suspense fallback={<p><HomeCopy id="loadingVehicles" /></p>}><HomeFleetVehicles /></Suspense>
        <a href="/our-fleet" className="view-fleet"><HomeCopy id="viewAll" /> <span>→</span></a>
      </section>

      <Suspense fallback={<section className="reviews section"><p><HomeCopy id="reviewLoading" /></p></section>}>
        <CustomerReviews />
      </Suspense>

      <section className="discover" id="how"><div><span className="kicker light"><HomeCopy id="discoverKicker" /></span><h2><HomeCopy id="discoverTitle" /></h2><p><HomeCopy id="discoverText" /></p><a className="white-btn" href="#booking"><HomeCopy id="start" /> <span>→</span></a></div></section>
    </main>
  );
}



async function CustomerReviews() {
  const approvedReviews = await getApprovedReviews();

  return (
    <section className="reviews section" id="reviews">
      <div className="section-heading"><span className="kicker"><HomeCopy id="reviewKicker" /></span><h2><HomeCopy id="reviewTitle" /></h2><p><HomeCopy id="reviewIntro" /></p></div>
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
            sampleIndex: index,
          })),
        ].slice(0, 6).map((review) => (
          <article className="review-card" key={review.id}>
            <span className="quote-mark">“</span>
            <div className="stars" aria-label={`${review.rating} out of 5 stars`}>
              {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
            </div>
            <LocalizedReviewText quote={review.quote} detail={review.detail} sampleIndex={"sampleIndex" in review ? review.sampleIndex : undefined} />
            <div className="review-person">
              <span className="person-avatar">{review.name.charAt(0)}</span>
              <span><b>{review.name}</b></span>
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
    return <p role="alert"><HomeCopy id="fleetError" /></p>;
  }

  if (vehicles.length === 0) {
    return <p><HomeCopy id="empty" /></p>;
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
              <div className="car-image"><HomeCopy id="photo" /></div>
            )}
            <div className="car-meta">
              <span>{vehicle.category}</span>
              <span>{vehicle.transmission}</span>
            </div>
            <div className="car-title-row">
              <h3><a href={`/vehicle/${vehicle.id}`}>{vehicle.name}</a></h3>
            </div>
            <div className="car-book">
              <span>{vehicle.daily_rate} MAD<HomeCopy id="perDay" /></span>
              <a href={`/vehicle/${vehicle.id}`}><><HomeCopy id="viewDetails" /> →</></a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
