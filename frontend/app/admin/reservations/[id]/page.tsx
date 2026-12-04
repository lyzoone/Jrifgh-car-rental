import { Suspense } from "react";

export default function AdminReservationDetailsPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div style={{ padding: "48px 7%" }}>Loading details...</div>}>
      <AdminReservationDetailsPageContent {...props} />
    </Suspense>
  );
}

async function AdminReservationDetailsPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const groups = [
    {
      title: "Customer Information",
      fields: [["Customer name", "Will load from customer record"], ["Email address", "Will load from customer record"], ["Phone number", "Will load from customer record"]],
    },
    {
      title: "Rental Details",
      fields: [["Vehicle", "Will load from reservation"], ["Pickup location", "Will load from reservation"], ["Pickup date and time", "Will load from reservation"], ["Return location", "Will load from reservation"], ["Return date and time", "Will load from reservation"]],
    },
    {
      title: "Payment Information",
      fields: [["Rental total", "Will load from reservation"], ["Payment method", "Will load from payment record"], ["Payment status", "Will load from payment record"], ["Transaction reference", "Will load from payment record"]],
    },
  ];

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
        <a href="/admin/reservations" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO RESERVATIONS</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "18px", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION · RESERVATION DETAILS</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(29px, 4vw, 38px)", letterSpacing: "-1px" }}>Reservation Details</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "11px" }}>Reference: <strong style={{ color: "#263740" }}>{id}</strong></p>
          </div>
          <span style={{ background: "#fff4dd", color: "#8a6827", padding: "10px 14px", borderRadius: "3px", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>STATUS · PENDING DATA</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.7fr) minmax(220px, .8fr)", gap: "18px", alignItems: "start" }}>
          <div style={{ display: "grid", gap: "16px" }}>
            {groups.map((group) => (
              <section key={group.title} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                <h2 style={{ margin: "0 0 17px", color: "#23323a", fontSize: "16px" }}>{group.title}</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "17px" }}>
                  {group.fields.map(([label, value]) => (
                    <div key={label}>
                      <p style={{ margin: "0 0 6px", color: "#879197", fontSize: "9px", fontWeight: 800, letterSpacing: ".5px" }}>{label.toUpperCase()}</p>
                      <p style={{ margin: 0, color: "#43535b", fontSize: "11px" }}>{value}</p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <aside style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
            <h2 style={{ margin: "0 0 9px", color: "#23323a", fontSize: "16px" }}>Reservation Actions</h2>
            <p style={{ margin: "0 0 17px", color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Status controls will be enabled when reservation records are connected.</p>
            {["Confirm Reservation", "Mark as Completed", "Cancel Reservation"].map((action) => (
              <button key={action} type="button" disabled style={{ width: "100%", padding: "11px 10px", marginBottom: "9px", border: "1px solid #e3e9eb", borderRadius: "3px", background: "#f5f8f8", color: "#9aa4a8", fontSize: "9px", fontWeight: 800, cursor: "not-allowed" }}>{action}</button>
            ))}
            <a href="/admin/reservations" style={{ display: "block", marginTop: "10px", textAlign: "center", color: "#087c8b", fontSize: "10px", fontWeight: 800 }}>Return to reservations</a>
          </aside>
        </div>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This is the admin details layout. Customer, rental, and payment information will load from FastAPI and PostgreSQL. Reservation actions will be protected by administrator permissions before launch.
        </p>
      </div>
    </main>
  );
}
