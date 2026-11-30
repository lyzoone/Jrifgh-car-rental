export default function MyReservationsPage() {
  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">CUSTOMER AREA</span>
          <h2>My Reservations</h2>
          <p>View and manage your upcoming and previous JRIFGH car rentals.</p>
        </div>

        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "20px" }}>
            <SummaryCard title="Upcoming Reservations" description="Your confirmed future car rentals will appear here." />
            <SummaryCard title="Past Reservations" description="Review completed rentals and your previous bookings." />
            <SummaryCard title="Reservation Requests" description="Track requests that are waiting for confirmation." />
          </div>

          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px", textAlign: "center" }}>
            <h3 style={{ margin: "0 0 9px", color: "#17323b", fontSize: "18px" }}>No reservations to display</h3>
            <p style={{ maxWidth: "560px", margin: "0 auto", color: "#66737b", fontSize: "13px", lineHeight: 1.7 }}>
              Once you sign in and make a reservation, your booking details and reservation status will appear here.
            </p>
            <a href="/our-fleet" className="primary-btn" style={{ display: "inline-block", marginTop: "18px" }}>
              Explore Our Fleet
            </a>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginTop: "20px" }}>
            <a href="/my-account" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              ← Back to My Account
            </a>
            <a href="/sign-in" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              Sign In
            </a>
          </div>
        </div>

        <p style={{ maxWidth: "720px", margin: "18px auto 0", fontSize: "12px", lineHeight: 1.7, color: "#66737b", textAlign: "center" }}>
          This page is a layout only. Reservation records and status updates will be connected after customer authentication and the FastAPI backend are implemented.
        </p>
      </section>
    </main>
  );
}

function SummaryCard({ title, description }: { title: string; description: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
      <h3 style={{ margin: "0 0 9px", color: "#17323b", fontSize: "15px" }}>{title}</h3>
      <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>{description}</p>
    </div>
  );
}
