const vehicleStatuses = ["Available", "Rented", "Maintenance"];

export default function AdminVehiclesPage() {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Vehicles</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Manage your fleet, vehicle details, rental rates, and availability.</p>
          </div>
          <button type="button" disabled style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#a9c5c9", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "not-allowed" }}>+ ADD VEHICLE</button>
        </div>

        <section aria-label="Fleet summary" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Total Vehicles", "—"],
            ["Available", "—"],
            ["Currently Rented", "—"],
            ["In Maintenance", "—"],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{label.toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
            <div>
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Fleet Inventory</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>Your registered vehicles will appear here.</p>
            </div>
            <input aria-label="Search vehicles" type="search" placeholder="Search by vehicle name" disabled style={{ width: "min(100%, 250px)", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px 12px", fontSize: "10px", background: "#f9fbfb" }} />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
            {["All Vehicles", ...vehicleStatuses].map((status, index) => (
              <span key={status} style={{ border: index === 0 ? "1px solid #087c8b" : "1px solid #e3e9eb", background: index === 0 ? "#eaf5f6" : "#fff", color: index === 0 ? "#087c8b" : "#66737b", borderRadius: "3px", padding: "8px 11px", fontSize: "9px", fontWeight: 700 }}>{status}</span>
            ))}
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "700px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f5f8f8" }}>
                  {["VEHICLE", "CATEGORY", "DAILY RATE", "TRANSMISSION", "FUEL", "STATUS", "ACTIONS"].map((heading) => (
                    <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7} style={{ padding: "42px 15px", textAlign: "center", borderBottom: "1px solid #e3e9eb" }}>
                    <p style={{ margin: "0 0 7px", color: "#43535b", fontSize: "12px", fontWeight: 700 }}>No vehicles added yet</p>
                    <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Your fleet inventory will appear here after vehicle management is connected to the backend and database.</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ marginTop: "18px", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "21px" }}>
          <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "15px" }}>Vehicle availability statuses</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
            {[
              ["Available", "Can be selected for eligible rental dates."],
              ["Rented", "Currently assigned to an active rental."],
              ["Maintenance", "Temporarily unavailable for bookings."],
            ].map(([status, description]) => (
              <div key={status} style={{ border: "1px solid #e8edef", borderRadius: "4px", padding: "13px" }}>
                <p style={{ margin: "0 0 5px", color: "#263740", fontSize: "11px", fontWeight: 800 }}>{status}</p>
                <p style={{ margin: 0, color: "#78858b", fontSize: "10px", lineHeight: 1.6 }}>{description}</p>
              </div>
            ))}
          </div>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This page is the management layout only. Adding, editing, searching, filtering, and changing vehicle availability will be enabled after the FastAPI backend and PostgreSQL database are connected.
        </p>
      </div>
    </main>
  );
}
