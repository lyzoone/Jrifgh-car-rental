export default function MyAccountPage() {
  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">CUSTOMER AREA</span>
          <h2>My Account</h2>
          <p>Manage your JRIFGH profile and keep track of your car rental reservations.</p>
        </div>

        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginBottom: "20px" }}>
            <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "18px" }}>Welcome to your account</h3>
            <p style={{ margin: 0, color: "#66737b", fontSize: "13px", lineHeight: 1.7 }}>
              Your personal account dashboard will bring your profile, reservations, and payment information together in one place.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "18px" }}>
              <a href="/sign-in" className="primary-btn">Sign In</a>
              <a href="/register" className="secondary-btn">Create an Account</a>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
            <DashboardCard href="/my-profile" title="My Profile" description="View and update your personal and contact information." />
            <DashboardCard href="/my-reservations" title="My Reservations" description="See your upcoming and previous car rental reservations." />
            <DashboardCard href="/payment-history" title="Payment History" description="Review payments and refunds related to your reservations." />
          </div>

          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginTop: "20px" }}>
            <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "16px" }}>Your reservations</h3>
            <p style={{ margin: 0, color: "#66737b", fontSize: "13px", lineHeight: 1.7 }}>
              Your reservation list will appear here after you sign in and make a booking.
            </p>
            <a href="/my-reservations" style={{ display: "inline-block", marginTop: "16px", color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              View My Reservations →
            </a>
          </div>
        </div>

        <p style={{ maxWidth: "720px", margin: "18px auto 0", fontSize: "12px", lineHeight: 1.7, color: "#66737b", textAlign: "center" }}>
          This is the initial dashboard layout. Sign-in, profile updates, reservations, and payment records will be connected after the secure FastAPI backend and database are implemented.
        </p>
      </section>
    </main>
  );
}

function DashboardCard({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <a href={href} style={{ display: "block", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", textDecoration: "none", color: "inherit", transition: "border-color 0.2s, transform 0.2s" }}>
      <h3 style={{ margin: "0 0 9px", color: "#17323b", fontSize: "15px" }}>{title}</h3>
      <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>{description}</p>
      <span style={{ display: "inline-block", marginTop: "15px", color: "#087c8b", fontSize: "10px", fontWeight: 700, letterSpacing: "0.05em" }}>
        VIEW DETAILS →
      </span>
    </a>
  );
}
