import { Suspense } from "react";

const profileSections = [
  {
    title: "Personal information",
    fields: [
      ["Full name", "—"],
      ["Customer ID", "—"],
      ["Email address", "—"],
      ["Phone number", "—"],
    ],
  },
  {
    title: "Account information",
    fields: [
      ["Account status", "—"],
      ["Registration date", "—"],
      ["Last sign-in", "—"],
    ],
  },
];

async function CustomerReference({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>
      Customer reference: {id}
    </p>
  );
}

export default function AdminCustomerDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1080px", margin: "0 auto" }}>
        <a href="/admin/customers" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO CUSTOMERS</a>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION / CUSTOMERS</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Customer Details</h1>
          <Suspense fallback={<p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>Loading customer reference...</p>}>
            <CustomerReference params={params} />
          </Suspense>
        </div>

        <section style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(250px, .8fr)", gap: "18px", alignItems: "start" }}>
          <div style={{ display: "grid", gap: "16px" }}>
            {profileSections.map((section) => (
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

            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "16px" }}>
                <div>
                  <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "16px" }}>Reservation history</h2>
                  <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>Bookings associated with this customer.</p>
                </div>
                <a href="/admin/reservations" style={{ color: "#087c8b", fontSize: "9px", fontWeight: 800 }}>VIEW ALL RESERVATIONS →</a>
              </div>
              <div style={{ border: "1px dashed #d7e1e3", borderRadius: "4px", padding: "28px 16px", textAlign: "center" }}>
                <p style={{ margin: "0 0 6px", color: "#43535b", fontSize: "12px", fontWeight: 700 }}>No reservations to display</p>
                <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>This customer's booking history will appear here when reservation records are connected.</p>
              </div>
            </div>
          </div>

          <aside style={{ display: "grid", gap: "16px" }}>
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <h2 style={{ margin: "0 0 14px", color: "#23323a", fontSize: "16px" }}>Customer overview</h2>
              <div style={{ display: "grid", gap: "13px" }}>
                {[["Total reservations", "—"], ["Completed rentals", "—"], ["Cancelled reservations", "—"]].map(([label, value]) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: "12px", borderBottom: "1px solid #edf1f2", paddingBottom: "11px" }}>
                    <span style={{ color: "#718087", fontSize: "10px" }}>{label}</span>
                    <strong style={{ color: "#263740", fontSize: "11px" }}>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "16px" }}>Admin actions</h2>
              <button type="button" disabled style={{ width: "100%", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px", background: "#f8fafa", color: "#9aa5a9", fontSize: "10px", fontWeight: 800 }}>UPDATE ACCOUNT STATUS</button>
              <p style={{ margin: "12px 0 0", color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Account management will be enabled with backend permissions and audit logging.</p>
            </div>
          </aside>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This is the customer details layout only. Personal information, account status, and reservation history will load securely from the FastAPI backend and PostgreSQL database later.
        </p>
      </div>
    </main>
  );
}
