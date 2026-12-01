const pricingAreas = [
  {
    title: "Vehicle base rates",
    description: "Set the standard daily rental price for each vehicle in your fleet.",
    columns: ["VEHICLE", "DAILY RATE", "CURRENCY", "ACTIONS"],
  },
  {
    title: "Rental duration discounts",
    description: "Define optional discounts for longer bookings, such as weekly or monthly rentals.",
    columns: ["DISCOUNT RULE", "MINIMUM DURATION", "DISCOUNT", "STATUS"],
  },
  {
    title: "Seasonal pricing",
    description: "Set date-based rates for busy periods, holidays, or other approved seasons.",
    columns: ["SEASON", "START DATE", "END DATE", "RATE ADJUSTMENT"],
  },
  {
    title: "Additional charges",
    description: "Configure approved extras separately from the vehicle's base rental price.",
    columns: ["CHARGE", "PRICING TYPE", "AMOUNT", "STATUS"],
  },
];

export default function AdminPricingPage() {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Pricing</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Manage rental rates, discounts, seasonal pricing, and additional charges.</p>
          </div>
          <button type="button" disabled style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#a9c5c9", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "not-allowed" }}>+ ADD PRICING RULE</button>
        </div>

        <section aria-label="Pricing overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Vehicle base rates", "—"],
            ["Active discounts", "—"],
            ["Seasonal rules", "—"],
            ["Additional charges", "—"],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{label.toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        <section style={{ display: "grid", gap: "16px" }}>
          {pricingAreas.map((area) => (
            <div key={area.title} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <div style={{ marginBottom: "17px" }}>
                <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "16px" }}>{area.title}</h2>
                <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>{area.description}</p>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: "560px", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ background: "#f5f8f8" }}>
                      {area.columns.map((heading) => (
                        <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={area.columns.length} style={{ padding: "27px 15px", textAlign: "center" }}>
                        <p style={{ margin: "0 0 6px", color: "#43535b", fontSize: "11px", fontWeight: 700 }}>No {area.title.toLowerCase()} configured</p>
                        <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Pricing records will appear here when pricing management is connected.</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>

        <section style={{ marginTop: "18px", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "21px" }}>
          <h2 style={{ margin: "0 0 10px", color: "#23323a", fontSize: "15px" }}>Pricing principles</h2>
          <ul style={{ margin: 0, paddingLeft: "18px", color: "#66737b", fontSize: "10px", lineHeight: 1.9 }}>
            <li>Show customers the full price breakdown before they submit a booking.</li>
            <li>Apply the correct rate based on the vehicle and rental dates.</li>
            <li>Make discounts and extra charges clear and consistent.</li>
            <li>Keep a record of pricing changes so administrators can review them.</li>
          </ul>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This is the pricing management layout only. No rental prices or business fees have been set here. Creating and editing rules, calculating booking totals, and saving pricing history will be implemented with the FastAPI backend and PostgreSQL database.
        </p>
      </div>
    </main>
  );
}
