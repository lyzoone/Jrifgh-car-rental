import { Suspense } from "react";
import VehicleImage from "../components/VehicleImage";
import FleetPageCopy from "../components/FleetPageCopy";
import VehicleLocalizedText from "../components/VehicleLocalizedText";
import { getVehicleFallbackImages, getVehicles, type Vehicle } from "../../lib/vehicles";

export default function OurFleetPage() {
  return (
    <main>
      <section className="section fleet">
        <FleetPageCopy variant="intro" />

        <Suspense fallback={<p><FleetPageCopy variant="loading" /></p>}>
          <FleetVehicles />
        </Suspense>
      </section>

      <section className="discover">
        <div><FleetPageCopy variant="discover" /></div>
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
        <FleetPageCopy variant="error" />
      </p>
    );
  }

  if (vehicles.length === 0) {
    return (
      <p>
        <FleetPageCopy variant="empty" />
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
              <VehicleImage
                className="car-image"
                src={primaryPhoto?.image_url ?? fallbackPhoto}
                fallbackSrc={fallbackPhoto}
                alt={primaryPhoto?.alt_text || vehicle.name}
                style={{ width: "100%", objectFit: "cover" }}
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
                <FleetPageCopy variant="photo" />
              </div>
            )}

            <div className="car-meta">
              <span><VehicleLocalizedText value={vehicle.category} kind="category" /></span>
              <span><VehicleLocalizedText value={vehicle.availability_status} kind="availability" /></span>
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

            <div className="car-book">
              <span>{vehicle.daily_rate} MAD<FleetPageCopy variant="perDay" /></span>
              <a href={`/vehicle/${vehicle.id}`}><><FleetPageCopy variant="details" /> →</></a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
