const filters = ["All Reservations", "Pending", "Confirmed", "Cancelled", "Completed"];

export default function AdminReservationsPage() {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Reservations</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Review customer bookings and oversee each rental from request to completion.</p>
          </div>
          <span style={{ background: "#e8f3f4", color: "#087c8b", padding: "10px 14px", borderRadius: "3px", fontSize: "9px", fontWeight: 800, letterSpacing: ".8px" }}>RESERVATION MANAGEMENT</span>
        </div>

        <section aria-label="Reservation summary" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Total Reservations", "—"],
            ["Pending Review", "—"],
            ["Confirmed", "—"],
            ["Completed", "—"],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{label.toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", marginBottom: "18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "17px" }}>
            <div>
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Reservation Records</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>Search and filter reservations when live booking data is connected.</p>
            </div>
            <input aria-label="Search reservations" type="search" placeholder="Search by reference or customer" disabled style={{ width: "min(100%, 270px)", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px 12px", fontSize: "10px", background: "#f9fbfb" }} />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
            {filters.map((filter, index) => (
              <span key={filter} style={{ border: index === 0 ? "1px solid #087c8b" : "1px solid #e3e9eb", background: index === 0 ? "#eaf5f6" : "#fff", color: index === 0 ? "#087c8b" : "#66737b", borderRadius: "3px", padding: "8px 11px", fontSize: "9px", fontWeight: 700 }}>{filter}</span>
            ))}
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "720px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f5f8f8" }}>
                  {["REFERENCE", "CUSTOMER", "VEHICLE", "PICKUP", "RETURN", "STATUS", "PAYMENT"].map((heading) => (
                    <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7} style={{ padding: "42px 15px", textAlign: "center", borderBottom: "1px solid #e3e9eb" }}>
                    <p style={{ margin: "0 0 7px", color: "#43535b", fontSize: "12px", fontWeight: 700 }}>No reservations yet</p>
                    <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Customer bookings will appear here after the booking system is connected to the database.</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div style={{ background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", padding: "15px 17px" }}>
          <p style={{ margin: 0, color: "#78633b", fontSize: "10px", lineHeight: 1.8 }}>
            <strong>Not connected yet:</strong> Search, filters, reservation records, and status updates are currently a visual layout. We'll connect them to FastAPI and PostgreSQL later. No real bookings or customer information are displayed here.
          </p>
        </div>
      </div>
    </main>
  );
}
