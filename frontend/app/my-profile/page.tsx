export default function MyProfilePage() {
  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">CUSTOMER AREA</span>
          <h2>My Profile</h2>
          <p>View and manage the personal information associated with your JRIFGH account.</p>
        </div>

        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px" }}>
            <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "17px" }}>Personal Information</h3>
            <p style={{ margin: "0 0 22px", color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>
              Your saved account information will appear here after you sign in.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
              <ProfileField label="First Name" />
              <ProfileField label="Last Name" />
              <ProfileField label="Email Address" />
              <ProfileField label="Phone Number" />
            </div>

            <button type="button" disabled style={{ width: "100%", marginTop: "24px", padding: "13px", border: 0, borderRadius: "3px", background: "#087c8b", color: "#fff", fontWeight: 800, fontSize: "12px", opacity: 0.55, cursor: "not-allowed" }}>
              Save Changes
            </button>
            <p style={{ margin: "12px 0 0", color: "#849198", fontSize: "11px", textAlign: "center", lineHeight: 1.6 }}>
              Profile editing will be enabled when secure customer accounts are connected to the backend.
            </p>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginTop: "20px" }}>
            <a href="/my-account" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              ← Back to My Account
            </a>
            <a href="/my-reservations" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              My Reservations →
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

function ProfileField({ label }: { label: string }) {
  return (
    <label style={{ display: "grid", gap: "8px", color: "#354b53", fontSize: "11px", fontWeight: 700 }}>
      {label}
      <input
        type="text"
        disabled
        placeholder="Available after sign in"
        style={{ width: "100%", padding: "12px", border: "1px solid #dce5e7", borderRadius: "3px", background: "#f7f9f9", color: "#849198", fontSize: "12px" }}
      />
    </label>
  );
}
