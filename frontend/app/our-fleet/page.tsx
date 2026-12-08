import { Suspense } from "react";
import { getVehicleFallbackImages, getVehicles, type Vehicle } from "../../lib/vehicles";

export default function OurFleetPage() {
  return (
    <main>
      <section className="section fleet">
        <div className="section-heading">
          <span className="kicker">FIND THE RIGHT CAR FOR YOUR JOURNEY</span>
          <h2>Our Fleet</h2>
          <p>Explore the vehicles in the JRIFGH fleet and choose the one that suits your trip.</p>
        </div>

        <Suspense fallback={<p>Loading our fleet...</p>}>
          <FleetVehicles />
        </Suspense>
      </section>

      <section className="discover">
        <div>
          <span className="kicker light">READY TO HIT THE ROAD?</span>
          <h2>Your Morocco journey<br /><em>starts with the right car.</em></h2>
          <p>Tell us your travel dates and preferred pick-up location. Our team can help you choose a vehicle.</p>
          <a className="white-btn" href="/booking">Plan Your Rental <span>→</span></a>
        </div>
      </section>
    </main>
  );
}

async function FleetVehicles() {
  let vehicles: Vehicle[];

  try {
    vehicles = await getVehicles();
  } catch {
    return (
      <p role="alert">
        We couldn’t load the fleet right now. Please try again shortly.
      </p>
    );
  }

  if (vehicles.length === 0) {
    return (
      <p>
        Our vehicles are being added to the fleet. Please check back soon or contact us for assistance.
      </p>
    );
  }

  return (
    <div className="car-grid">
      {vehicles.map((vehicle) => {
        const primaryPhoto =
          vehicle.photos?.find((photo) => photo.is_primary) ??
          vehicle.photos?.[0];
        const fallbackPhoto = getVehicleFallbackImages(vehicle)[0];

        return (
          <article className="car-card" key={vehicle.id}>
            {primaryPhoto || fallbackPhoto ? (
              <img
                className="car-image"
                src={primaryPhoto?.image_url ?? fallbackPhoto}
                alt={primaryPhoto?.alt_text || vehicle.name}
                style={{ width: "100%", objectFit: "cover" }}
                onError={(event) => {
                  const image = event.currentTarget;
                  if (fallbackPhoto && image.dataset.fallbackApplied !== "true") {
                    image.dataset.fallbackApplied = "true";
                    image.src = fallbackPhoto;
                  } else {
                    image.style.display = "none";
                  }
                }}
              />
            ) : (
              <div
                className="car-image"
                style={{
                  display: "grid",
                  placeItems: "center",
                  background: "linear-gradient(135deg, #e5f0f1, #cbdfe2)",
                  color: "#075d6b",
                  fontSize: "13px",
                  fontWeight: 700,
                  letterSpacing: "1px",
                }}
              >
                PHOTO COMING SOON
              </div>
            )}

            <div className="car-meta">
              <span>{vehicle.category}</span>
              <span>{vehicle.availability_status}</span>
            </div>

            <div className="car-title-row">
              <h3>
                <a
                  href={`/vehicle/${vehicle.id}`}
                  style={{ color: "inherit", textDecoration: "none" }}
                >
                  {vehicle.name}
                </a>
              </h3>
            </div>

            <p style={{ padding: "0 8px 12px", margin: 0, color: "#66737b", fontSize: "11px", lineHeight: 1.7 }}>
              {vehicle.description || `${vehicle.brand} ${vehicle.model}`}
            </p>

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
