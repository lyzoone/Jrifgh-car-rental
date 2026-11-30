const metrics = [
  { label: "TOTAL RESERVATIONS", value: "—", note: "Booking records will appear here" },
  { label: "PENDING REQUESTS", value: "—", note: "Requests awaiting review" },
  { label: "ACTIVE VEHICLES", value: "—", note: "Fleet availability overview" },
  { label: "REVENUE", value: "—", note: "Payment totals will appear here" },
];

const management = [
  { number: "01", title: "Manage Reservations", description: "Review booking requests, confirm reservations, and update rental status.", href: "/admin/reservations" },
  { number: "02", title: "Manage Vehicles", description: "Add vehicles, update details and photos, and manage availability.", href: "/admin/vehicles" },
  { number: "03", title: "Manage Customers", description: "View customer accounts and their rental history.", href: "/admin/customers" },
  { number: "04", title: "Manage Payments", description: "Review payment records, statuses, and refunds.", href: "/admin/payments" },
  { number: "05", title: "Manage Pricing", description: "Maintain daily rates and pricing rules for the fleet.", href: "/admin/pricing" },
  { number: "06", title: "Manage Locations", description: "Maintain office, airport, pickup, and return locations.", href: "/admin/locations" },
];

export default function AdminDashboardPage() {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "20px", flexWrap: "wrap", marginBottom: "30px" }}>
          <div>
            <span className="kicker">JRIFGH MANAGEMENT</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d3038", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Admin Dashboard</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Your central workspace for managing the car-rental business.</p>
          </div>
          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "4px", padding: "10px 14px", color: "#66737b", fontSize: "10px", fontWeight: 700, letterSpacing: ".5px" }}>
            ADMIN AREA · SETUP IN PROGRESS
          </div>
        </div>

        <section aria-label="Business overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(205px, 1fr))", gap: "14px", marginBottom: "34px" }}>
          {metrics.map((metric) => (
            <div key={metric.label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <div style={{ color: "#718087", fontSize: "9px", fontWeight: 800, letterSpacing: "1px" }}>{metric.label}</div>
              <div style={{ color: "#17323b", fontSize: "30px", fontWeight: 800, margin: "13px 0 5px" }}>{metric.value}</div>
              <div style={{ color: "#879197", fontSize: "10px" }}>{metric.note}</div>
            </div>
          ))}
        </section>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "15px", flexWrap: "wrap", marginBottom: "16px" }}>
          <div>
            <h2 style={{ color: "#23323a", fontSize: "19px", margin: "0 0 5px" }}>Business Management</h2>
            <p style={{ color: "#7a878d", fontSize: "11px", margin: 0 }}>Choose an area to manage.</p>
          </div>
        </div>

        <section aria-label="Management sections" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(285px, 1fr))", gap: "14px" }}>
          {management.map((item) => (
            <a key={item.number} href={item.href} style={{ display: "block", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", textDecoration: "none", color: "inherit" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "17px" }}>
                <span style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: "1px" }}>{item.number}</span>
                <span aria-hidden="true" style={{ color: "#087c8b", fontSize: "18px" }}>↗</span>
              </div>
              <h3 style={{ margin: "0 0 8px", color: "#20343c", fontSize: "15px" }}>{item.title}</h3>
              <p style={{ margin: 0, color: "#66737b", fontSize: "11px", lineHeight: 1.75 }}>{item.description}</p>
              <div style={{ color: "#087c8b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px", marginTop: "18px" }}>OPEN SECTION →</div>
            </a>
          ))}
        </section>

        <div style={{ marginTop: "26px", background: "#eaf5f6", borderLeft: "3px solid #087c8b", padding: "16px 18px", borderRadius: "2px" }}>
          <p style={{ margin: 0, color: "#4e626a", fontSize: "10px", lineHeight: 1.8 }}>
            <strong style={{ color: "#17323b" }}>Development note:</strong> This is the dashboard interface only. Live figures, management actions, and admin sign-in will be connected to the FastAPI backend and database. Access control must be implemented before this area is used with real customer or business data.
          </p>
        </div>
      </div>
    </main>
  );
}
