import { Suspense } from "react";
import VehicleImage from "../../components/VehicleImage";
import { getVehicle, getVehicleFallbackImages } from "../../../lib/vehicles";

export default function VehicleDetailsPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div style={{ padding: "48px 7%" }}>Loading details...</div>}>
      <VehicleDetailsPageContent {...props} />
    </Suspense>
  );
}

async function VehicleDetailsPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let vehicle;
  try {
    vehicle = await getVehicle(id);
  } catch {
    return (
      <main className="section">
        <div className="section-heading">
          <h2>Vehicle details unavailable</h2>
          <p>We couldn’t load this vehicle right now. Please try again shortly.</p>
          <a className="white-btn" href="/our-fleet">Back to Our Fleet</a>
        </div>
      </main>
    );
  }

  if (!vehicle) {
    return (
      <main className="section">
        <div className="section-heading">
          <h2>Vehicle not found</h2>
          <p>This vehicle could not be found in our fleet.</p>
          <a className="white-btn" href="/our-fleet">Back to Our Fleet</a>
        </div>
      </main>
    );
  }

  const primaryPhoto =
    vehicle.photos?.find((photo) => photo.is_primary) ?? vehicle.photos?.[0];
  const fallbackImages = getVehicleFallbackImages(vehicle);
  const fallbackImage = fallbackImages[0];
  const mainImageUrl = primaryPhoto?.image_url ?? fallbackImage;

  return (
    <main>
      <section className="section">
        <a href="/our-fleet" style={{ color: "#08717d", fontWeight: 700, textDecoration: "none" }}>
          ← Back to Our Fleet
        </a>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: "36px",
            alignItems: "center",
            marginTop: "28px",
          }}
        >
          <div>
            {mainImageUrl ? (
              <VehicleImage
                src={mainImageUrl}
                fallbackSrc={fallbackImage}
                alt={primaryPhoto?.alt_text || vehicle.name}
                style={{ width: "100%", minHeight: "300px", objectFit: "cover", borderRadius: "16px" }}
              />
            ) : (
              <div
                style={{
                  minHeight: "300px",
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "16px",
                  background: "linear-gradient(135deg, #e5f0f1, #cbdfe2)",
                  color: "#075d6b",
                  fontSize: "14px",
                  fontWeight: 700,
                  letterSpacing: "1px",
                }}
              >
                PHOTO COMING SOON
              </div>
            )}
            {fallbackImages.length > 1 && (
              <div style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
                {fallbackImages.slice(1).map((imageUrl) => (
                  <img
                    key={imageUrl}
                    src={imageUrl}
                    alt={`${vehicle.name} additional view`}
                    style={{ width: "120px", height: "84px", objectFit: "cover", borderRadius: "10px" }}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <span className="kicker">{vehicle.category.toUpperCase()}</span>
            <h1 style={{ fontSize: "clamp(32px, 5vw, 52px)", margin: "12px 0" }}>{vehicle.name}</h1>
            <p style={{ color: "#66737b", lineHeight: 1.8 }}>
              {vehicle.description || `${vehicle.brand} ${vehicle.model}`}
            </p>

            <h2 style={{ marginTop: "28px" }}>Vehicle details</h2>
            <ul style={{ color: "#66737b", lineHeight: 2, paddingLeft: "20px" }}>
              {vehicle.year && <li>Year: {vehicle.year}</li>}
              <li>Transmission: {vehicle.transmission}</li>
              <li>Fuel: {vehicle.fuel_type}</li>
              <li>Seats: {vehicle.seats}</li>
              <li>Luggage capacity: {vehicle.luggage_capacity}</li>
              <li>Availability: {vehicle.availability_status}</li>
            </ul>

            <p style={{ fontSize: "20px", fontWeight: 700, color: "#075d6b", marginTop: "20px" }}>
              {vehicle.daily_rate} MAD / day
            </p>

            <a
              href={`/booking?vehicle_id=${vehicle.id}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "12px",
                marginTop: "20px",
                padding: "15px 26px",
                borderRadius: "10px",
                background: "#08717d",
                color: "#ffffff",
                fontSize: "15px",
                fontWeight: 700,
                letterSpacing: "0.2px",
                textDecoration: "none",
                boxShadow: "0 8px 20px rgba(8, 113, 125, 0.2)",
                transition: "background 160ms ease, transform 160ms ease",
              }}
            >
              Book This Car <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
