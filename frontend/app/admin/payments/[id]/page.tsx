import { Suspense } from "react";

const paymentSections = [
  {
    title: "Transaction information",
    fields: [
      ["Payment reference", "—"],
      ["Reservation reference", "—"],
      ["Transaction date", "—"],
      ["Payment method", "—"],
      ["Provider transaction ID", "—"],
    ],
  },
  {
    title: "Customer information",
    fields: [
      ["Customer name", "—"],
      ["Email address", "—"],
      ["Phone number", "—"],
    ],
  },
  {
    title: "Payment summary",
    fields: [
      ["Rental amount", "—"],
      ["Additional charges", "—"],
      ["Refunded amount", "—"],
      ["Total paid", "—"],
      ["Payment status", "—"],
    ],
  },
];

async function PaymentReference({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>
      Payment reference: {id}
    </p>
  );
}

export default function AdminPaymentDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1080px", margin: "0 auto" }}>
        <a href="/admin/payments" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO PAYMENTS</a>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION / PAYMENTS</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Payment Details</h1>
          <Suspense fallback={<p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>Loading payment reference...</p>}><PaymentReference params={params} /></Suspense>
        </div>

        <section style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(250px, .8fr)", gap: "18px", alignItems: "start" }}>
          <div style={{ display: "grid", gap: "16px" }}>
            {paymentSections.map((section) => (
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
              <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "16px" }}>Payment actions</h2>
              <button type="button" disabled style={{ width: "100%", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px", background: "#f8fafa", color: "#9aa5a9", fontSize: "10px", fontWeight: 800 }}>PROCESS REFUND</button>
              <p style={{ margin: "12px 0 0", color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Refunds will only be available after verifying the transaction with the payment provider and implementing authorized backend controls.</p>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <h2 style={{ margin: "0 0 10px", color: "#23323a", fontSize: "15px" }}>Related reservation</h2>
              <p style={{ margin: "0 0 12px", color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>The reservation linked to this payment will be shown here.</p>
              <a href="/admin/reservations" style={{ color: "#087c8b", fontSize: "9px", fontWeight: 800 }}>VIEW RESERVATIONS →</a>
            </div>
          </aside>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This is the payment details layout only. Transaction information will be retrieved securely from the backend and payment provider. Never store full card numbers or security codes in this application.
        </p>
      </div>
    </main>
  );
}
