const locationTypes = [
  {
    title: "Rental offices",
    description: "Manage office addresses where customers can collect or return a vehicle.",
    columns: ["LOCATION", "CITY", "ADDRESS", "PICKUP / RETURN", "STATUS"],
  },
  {
    title: "Airport locations",
    description: "Manage airport handover points and the instructions customers need for delivery or collection.",
    columns: ["AIRPORT", "CITY", "MEETING POINT", "SERVICE", "STATUS"],
  },
  {
    title: "Other handover locations",
    description: "Manage any additional approved pickup or return locations offered to customers.",
    columns: ["LOCATION", "CITY", "ADDRESS / MEETING POINT", "SERVICE", "STATUS"],
  },
];

export default function AdminLocationsPage() {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Locations</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Manage office, airport, pickup, and vehicle return locations.</p>
          </div>
          <button type="button" disabled style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#a9c5c9", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "not-allowed" }}>+ ADD LOCATION</button>
        </div>

        <section aria-label="Location overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Rental offices", "—"],
            ["Airport locations", "—"],
            ["Other handover points", "—"],
            ["Active locations", "—"],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{label.toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        <section style={{ display: "grid", gap: "16px" }}>
          {locationTypes.map((group) => (
            <div key={group.title} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <div style={{ marginBottom: "17px" }}>
                <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "16px" }}>{group.title}</h2>
                <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>{group.description}</p>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: "620px", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ background: "#f5f8f8" }}>
                      {group.columns.map((heading) => (
                        <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={group.columns.length} style={{ padding: "27px 15px", textAlign: "center" }}>
                        <p style={{ margin: "0 0 6px", color: "#43535b", fontSize: "11px", fontWeight: 700 }}>No {group.title.toLowerCase()} configured</p>
                        <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Location records will appear here when location management is connected.</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>

        <section style={{ marginTop: "18px", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "21px" }}>
          <h2 style={{ margin: "0 0 10px", color: "#23323a", fontSize: "15px" }}>Location management principles</h2>
          <ul style={{ margin: 0, paddingLeft: "18px", color: "#66737b", fontSize: "10px", lineHeight: 1.9 }}>
            <li>Customers should only be able to select locations that are active and approved.</li>
            <li>Pickup and return availability should be configured separately where needed.</li>
            <li>Airport handover instructions should be clear and shared with the customer before pickup.</li>
            <li>Location changes should not silently alter the details of an existing reservation.</li>
          </ul>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This is the location management layout only. No office street address, airport meeting point, or service fee has been assumed. Adding and editing locations, enabling pickup and return options, and saving changes will be implemented with the FastAPI backend and PostgreSQL database.
        </p>
      </div>
    </main>
  );
}
