const detailSections = [
  {
    title: "Vehicle information",
    fields: [
      ["Vehicle name", "—"],
      ["Vehicle ID", "—"],
      ["Category", "—"],
      ["Description", "—"],
    ],
  },
  {
    title: "Rental specifications",
    fields: [
      ["Daily rental price", "—"],
      ["Transmission", "—"],
      ["Fuel type", "—"],
      ["Number of seats", "—"],
      ["Luggage capacity", "—"],
    ],
  },
  {
    title: "Availability",
    fields: [
      ["Current status", "—"],
      ["Availability notes", "—"],
    ],
  },
];

export default async function AdminVehicleDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1080px", margin: "0 auto" }}>
        <a href="/admin/vehicles" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO VEHICLES</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION / FLEET</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Vehicle Details</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>Vehicle reference: {id}</p>
          </div>
          <button type="button" disabled style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#a9c5c9", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "not-allowed" }}>EDIT VEHICLE</button>
        </div>

        <section style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(260px, .8fr)", gap: "18px", alignItems: "start" }}>
          <div style={{ display: "grid", gap: "16px" }}>
            {detailSections.map((section) => (
              <div key={section.title} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                <h2 style={{ margin: "0 0 18px", color: "#23323a", fontSize: "16px" }}>{section.title}</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "17px" }}>
                  {section.fields.map(([label, value]) => (
                    <div key={label}>
                      <p style={{ margin: "0 0 6px", color: "#879197", fontSize: "9px", fontWeight: 800, letterSpacing: ".5px" }}>{label.toUpperCase()}</p>
                      <p style={{ margin: 0, color: "#34454d", fontSize: "12px" }}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <aside style={{ display: "grid", gap: "16px" }}>
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "16px" }}>Vehicle photos</h2>
              <div style={{ minHeight: "175px", display: "grid", placeItems: "center", background: "#f5f8f8", border: "1px dashed #ccd8db", borderRadius: "4px", color: "#879197", fontSize: "11px", textAlign: "center", padding: "18px" }}>
                Vehicle photos will appear here when uploaded.
              </div>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "16px" }}>Management actions</h2>
              <div style={{ display: "grid", gap: "9px" }}>
                <button type="button" disabled style={{ border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px", background: "#f8fafa", color: "#9aa5a9", fontSize: "10px", fontWeight: 800 }}>EDIT DETAILS</button>
                <button type="button" disabled style={{ border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px", background: "#f8fafa", color: "#9aa5a9", fontSize: "10px", fontWeight: 800 }}>CHANGE AVAILABILITY</button>
              </div>
              <p style={{ margin: "12px 0 0", color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>These actions will be enabled when vehicle records and permissions are connected to the backend.</p>
            </div>
          </aside>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This is the admin vehicle details layout. Vehicle information and photos will load from PostgreSQL through the FastAPI backend in a later step.
        </p>
      </div>
    </main>
  );
}
