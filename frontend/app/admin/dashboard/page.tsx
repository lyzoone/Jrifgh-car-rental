const metrics = [
  { label: "Total Reservations", value: "—", note: "Reservation data will appear here" },
  { label: "Pending Requests", value: "—", note: "Bookings awaiting review" },
  { label: "Fleet Vehicles", value: "—", note: "Vehicles in your fleet" },
  { label: "Revenue", value: "—", note: "Recorded payment totals" },
];

const sections = [
  { number: "01", title: "Reservations", description: "Review booking requests, confirm rentals, and manage reservation status." },
  { number: "02", title: "Vehicles", description: "Add vehicles, update details, and manage availability." },
  { number: "03", title: "Customers", description: "Review customer profiles and their rental history." },
  { number: "04", title: "Payments", description: "Track payment records, pending amounts, and refunds." },
  { number: "05", title: "Pricing", description: "Manage daily rates and rental pricing rules." },
  { number: "06", title: "Locations", description: "Manage office, airport, and vehicle handover locations." },
];

export default function AdminDashboardPage() {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "20px", flexWrap: "wrap", marginBottom: "30px" }}>
          <div>
            <span className="kicker">JRIFGH MANAGEMENT</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Admin Dashboard</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>A central overview of your car rental operations.</p>
          </div>
          <div style={{ background: "#e8f3f4", color: "#087c8b", padding: "10px 14px", borderRadius: "3px", fontSize: "9px", fontWeight: 800, letterSpacing: "1px" }}>ADMIN AREA PREVIEW</div>
        </div>

        <section aria-label="Business overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px", marginBottom: "30px" }}>
          {metrics.map((metric) => (
            <div key={metric.label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "21px" }}>
              <p style={{ margin: "0 0 15px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>{metric.label}</p>
              <p style={{ margin: "0 0 8px", color: "#17323b", fontSize: "30px", fontWeight: 800 }}>{metric.value}</p>
              <p style={{ margin: 0, color: "#879197", fontSize: "9px", lineHeight: 1.5 }}>{metric.note}</p>
            </div>
          ))}
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "25px", marginBottom: "30px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "17px" }}>
            <div>
              <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "17px" }}>Recent Reservations</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>The latest customer bookings will appear here.</p>
            </div>
            <a href="/admin/reservations" style={{ color: "#087c8b", fontSize: "9px", fontWeight: 800, letterSpacing: ".5px" }}>VIEW ALL RESERVATIONS →</a>
          </div>
          <div style={{ border: "1px dashed #d7e1e3", borderRadius: "4px", padding: "30px 18px", textAlign: "center" }}>
            <p style={{ margin: "0 0 6px", color: "#43535b", fontSize: "12px", fontWeight: 700 }}>No reservations to display</p>
            <p style={{ margin: "0 auto", color: "#879197", fontSize: "10px", lineHeight: 1.7, maxWidth: "440px" }}>New bookings will appear here. Select any reservation to open its full details and manage the rental.</p>
          </div>
        </section>

        <section>
          <div style={{ marginBottom: "17px" }}>
            <span className="kicker">MANAGEMENT TOOLS</span>
            <h2 style={{ margin: "-7px 0 6px", color: "#23323a", fontSize: "21px" }}>Manage Your Business</h2>
            <p style={{ margin: 0, color: "#66737b", fontSize: "11px", lineHeight: 1.7 }}>The dashboard will provide access to these operational areas.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "13px" }}>
            {sections.map((section) => (
              <a key={section.number} href={section.title === "Vehicles" ? "/admin/vehicles" : section.title === "Reservations" ? "/admin/reservations" : section.title === "Customers" ? "/admin/customers" : section.title === "Payments" ? "/admin/payments" : section.title === "Pricing" ? "/admin/pricing" : section.title === "Locations" ? "/admin/locations" : "#"} aria-disabled={section.title !== "Vehicles" && section.title !== "Reservations" && section.title !== "Customers" && section.title !== "Payments" && section.title !== "Pricing" && section.title !== "Locations"} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px", display: "flex", gap: "15px", alignItems: "flex-start", textDecoration: "none", cursor: section.title === "Vehicles" || section.title === "Reservations" || section.title === "Customers" || section.title === "Payments" || section.title === "Pricing" || section.title === "Locations" ? "pointer" : "default" }}>
                <span style={{ color: "#087c8b", background: "#e8f3f4", borderRadius: "3px", padding: "9px 10px", fontSize: "10px", fontWeight: 800 }}>{section.number}</span>
                <div>
                  <h3 style={{ margin: "1px 0 7px", color: "#263740", fontSize: "13px" }}>{section.title}</h3>
                  <p style={{ margin: 0, color: "#66737b", fontSize: "10px", lineHeight: 1.7 }}>{section.description}</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        <p style={{ margin: "25px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          Development note: this is the dashboard layout only. Live business data and administrator sign-in/access protection will be implemented with the FastAPI backend and database before launch.
        </p>
      </div>
    </main>
  );
}
