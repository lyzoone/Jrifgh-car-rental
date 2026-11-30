export default function PaymentHistoryPage() {
  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">CUSTOMER AREA</span>
          <h2>Payment History</h2>
          <p>Review payments and refunds associated with your JRIFGH reservations.</p>
        </div>

        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "20px" }}>
            <SummaryCard title="Total Payments" description="Your completed rental payments will appear here." />
            <SummaryCard title="Pending Payments" description="Review payments that are awaiting confirmation." />
            <SummaryCard title="Refunds" description="Track any refunds associated with your bookings." />
          </div>

          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px" }}>
            <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "17px" }}>Transaction History</h3>
            <p style={{ margin: "0 0 20px", color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>
              Your payment transactions will be listed here after you sign in and make a reservation.
            </p>

            <div style={{ border: "1px dashed #d5e0e3", borderRadius: "4px", padding: "30px 18px", textAlign: "center" }}>
              <h4 style={{ margin: "0 0 8px", color: "#354b53", fontSize: "14px" }}>No transactions to display</h4>
              <p style={{ margin: 0, color: "#849198", fontSize: "12px", lineHeight: 1.7 }}>
                When a payment is processed, its date, amount, reservation reference, and status will appear here.
              </p>
            </div>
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

        <p style={{ maxWidth: "720px", margin: "18px auto 0", fontSize: "12px", lineHeight: 1.7, color: "#66737b", textAlign: "center" }}>
          This is a layout only. Real payment records and refund statuses will be displayed after secure payment processing and backend integration.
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
