import { Suspense } from "react";

export default function VehicleDetailsPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div style={{ padding: "48px 7%" }}>Loading details...</div>}>
      <VehicleDetailsPageContent {...props} />
    </Suspense>
  );
}

const vehicles: Record<string, { name: string; category: string; description: string }> = {
  "dacia-logan": {
    name: "Dacia Logan",
    category: "Sedan",
    description: "A practical choice for everyday journeys and exploring the city.",
  },
  "dacia-duster": {
    name: "Dacia Duster",
    category: "SUV",
    description: "Extra space and comfort for longer journeys and varied roads.",
  },
  "peugeot-208": {
    name: "Peugeot 208",
    category: "Economy",
    description: "A compact vehicle that is easy to drive around town.",
  },
  "renault-clio-5": {
    name: "Renault Clio 5",
    category: "Economy",
    description: "A comfortable compact option for city trips and day-to-day travel.",
  },
  "hyundai-tucson": {
    name: "Hyundai Tucson",
    category: "SUV",
    description: "A spacious option for families and longer trips.",
  },
  "dacia-sandero": {
    name: "Dacia Sandero",
    category: "Compact",
    description: "A practical, compact vehicle for getting around Morocco.",
  },
};

async function VehicleDetailsPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vehicle = vehicles[id];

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
            VEHICLE PHOTO
          </div>

          <div>
            <span className="kicker">{vehicle.category.toUpperCase()}</span>
            <h1 style={{ fontSize: "clamp(32px, 5vw, 52px)", margin: "12px 0" }}>{vehicle.name}</h1>
            <p style={{ color: "#66737b", lineHeight: 1.8 }}>{vehicle.description}</p>

            <h2 style={{ marginTop: "28px" }}>Vehicle details</h2>
            <p style={{ color: "#66737b", lineHeight: 1.8 }}>
              Specifications, rental price, and availability will be added after they are confirmed
              for this vehicle.
            </p>

            <a className="white-btn" href="/#contact" style={{ marginTop: "18px", display: "inline-flex" }}>
              Ask about this vehicle <span>→</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
