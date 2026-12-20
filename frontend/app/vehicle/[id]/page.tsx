import { Suspense } from "react";
import VehicleGallery from "../../components/VehicleGallery";
import VehicleText from "../../components/VehicleText";
import VehicleLocalizedText from "../../components/VehicleLocalizedText";
import { getVehicle, getVehicleFallbackImages } from "../../../lib/vehicles";

export default function VehicleDetailsPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div style={{ padding: "48px 7%" }}><VehicleText id="loading" /></div>}>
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
          <h2><VehicleText id="errorTitle" /></h2>
          <p><VehicleText id="errorText" /></p>
          <a className="white-btn" href="/our-fleet"><VehicleText id="back" /></a>
        </div>
      </main>
    );
  }

  if (!vehicle) {
    return (
      <main className="section">
        <div className="section-heading">
          <h2><VehicleText id="notFound" /></h2>
          <p><VehicleText id="notFoundText" /></p>
          <a className="white-btn" href="/our-fleet"><VehicleText id="back" /></a>
        </div>
      </main>
    );
  }

  const fallbackImages = getVehicleFallbackImages(vehicle);

  return (
    <main>
      <section className="section">
        <a href="/our-fleet" style={{ color: "#08717d", fontWeight: 700, textDecoration: "none" }}>
          <VehicleText id="back" />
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
          <VehicleGallery
            vehicleName={vehicle.name}
            photos={vehicle.photos ?? []}
            fallbackImages={fallbackImages}
          />

          <div>
            <span className="kicker"><VehicleLocalizedText value={vehicle.category} kind="category" /></span>
            <h1 style={{ fontSize: "clamp(32px, 5vw, 52px)", margin: "12px 0" }}>{vehicle.name}</h1>
            <p style={{ color: "#66737b", lineHeight: 1.8 }}>
              <VehicleLocalizedText value={vehicle.description || `${vehicle.brand} ${vehicle.model}`} kind="description" brand={vehicle.brand} model={vehicle.model} />
            </p>

            <h2 style={{ marginTop: "28px" }}><VehicleText id="details" /></h2>
            <ul style={{ color: "#66737b", lineHeight: 2, paddingLeft: "20px" }}>
              {vehicle.year && <li><><VehicleText id="year" />: {vehicle.year}</></li>}
              <li><><VehicleText id="transmission" />: <VehicleLocalizedText value={vehicle.transmission} kind="transmission" /></></li>
              <li><><VehicleText id="fuel" />: <VehicleLocalizedText value={vehicle.fuel_type} kind="fuel" /></></li>
              <li><><VehicleText id="seats" />: {vehicle.seats}</></li>
              <li><><VehicleText id="luggage" />: {vehicle.luggage_capacity}</></li>
              <li><><VehicleText id="availability" />: <VehicleLocalizedText value={vehicle.availability_status} kind="availability" /></></li>
            </ul>

            <p style={{ fontSize: "20px", fontWeight: 700, color: "#075d6b", marginTop: "20px" }}>
              {vehicle.daily_rate} MAD<VehicleText id="perDay" />
            </p>

            <a
              href="/booking"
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
              <><VehicleText id="book" /> <span aria-hidden="true">→</span></>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
