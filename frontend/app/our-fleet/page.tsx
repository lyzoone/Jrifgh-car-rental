const vehicles = [
  { name: "Dacia Logan", category: "Sedan", description: "A practical choice for everyday journeys and exploring the city." },
  { name: "Dacia Duster", category: "SUV", description: "Extra space and comfort for longer journeys and varied roads." },
  { name: "Peugeot 208", category: "Economy", description: "A compact vehicle that is easy to drive around town." },
  { name: "Renault Clio 5", category: "Economy", description: "A comfortable compact option for city trips and day-to-day travel." },
  { name: "Hyundai Tucson", category: "SUV", description: "A spacious option for families and longer trips." },
  { name: "Dacia Sandero", category: "Compact", description: "A practical, compact vehicle for getting around Morocco." },
];

export default function OurFleetPage() {
  return (
    <main>
      <section className="section fleet">
        <div className="section-heading">
          <span className="kicker">FIND THE RIGHT CAR FOR YOUR JOURNEY</span>
          <h2>Our Fleet</h2>
          <p>Explore the vehicles in the JRIFGH fleet and choose the one that suits your trip.</p>
        </div>

        <div className="car-grid">
          {vehicles.map((vehicle) => (
            <article className="car-card" key={vehicle.name}>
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
                VEHICLE PHOTO
              </div>
              <div className="car-meta">
                <span>{vehicle.category}</span>
                <span>JRIFGH fleet</span>
              </div>
              <div className="car-title-row">
                <h3>{vehicle.name}</h3>
              </div>
              <p style={{ padding: "0 8px 12px", margin: 0, color: "#66737b", fontSize: "11px", lineHeight: 1.7 }}>
                {vehicle.description}
              </p>
              <div className="car-book">
                <span>Contact us for rental rates</span>
                <a href="/#contact">Enquire →</a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="discover">
        <div>
          <span className="kicker light">READY TO HIT THE ROAD?</span>
          <h2>Your Morocco journey<br /><em>starts with the right car.</em></h2>
          <p>Tell us your travel dates and preferred pick-up location. Our team can help you choose a vehicle.</p>
          <a className="white-btn" href="/#booking">Plan Your Rental <span>→</span></a>
        </div>
      </section>
    </main>
  );
}
