const panelStyle = {
  background: "#fff",
  border: "1px solid #e1e9eb",
  borderRadius: "14px",
  padding: "clamp(20px, 3vw, 30px)",
  boxShadow: "0 10px 30px rgba(20, 57, 66, 0.05)",
};

const labelStyle = {
  display: "block",
  color: "#33464e",
  fontSize: "13px",
  fontWeight: 600,
  marginBottom: "7px",
};

const inputStyle = {
  width: "100%",
  padding: "12px 13px",
  border: "1px solid #d8e2e5",
  borderRadius: "8px",
  background: "#f8fafb",
  color: "#718087",
  font: "inherit",
};

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "13px 0", borderBottom: "1px solid #edf1f2", fontSize: "14px" }}>
      <span style={{ color: "#718087" }}>{label}</span>
      <strong style={{ color: "#263b43", textAlign: "right" }}>{value}</strong>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "58px 20px 48px", textAlign: "center" }}>
        <span className="kicker">ONE STEP CLOSER TO YOUR JOURNEY</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(34px, 5vw, 48px)", margin: "12px 0" }}>Review Your Reservation</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          Check your rental details and review the payment section before completing your reservation.
        </p>
      </section>

      <section style={{ maxWidth: "1080px", margin: "0 auto", padding: "42px 20px 72px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 310px), 1fr))", gap: "24px", alignItems: "start" }}>
          <div style={{ display: "grid", gap: "22px" }}>
            <div style={panelStyle}>
              <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 8px" }}>1. Reservation details</h2>
              <p style={{ color: "#718087", fontSize: "13px", lineHeight: 1.6, margin: "0 0 18px" }}>Your selected vehicle, locations, and rental dates will appear here after the booking step is connected.</p>
              <div style={{ background: "#f1f7f8", borderRadius: "9px", padding: "17px", marginBottom: "16px" }}>
                <span className="kicker" style={{ marginBottom: "8px" }}>SELECTED VEHICLE</span>
                <strong style={{ color: "#174c58", fontSize: "18px" }}>Vehicle not selected yet</strong>
                <p style={{ color: "#718087", fontSize: "12px", margin: "6px 0 0" }}>Your vehicle choice will be shown here.</p>
              </div>
              <DetailRow label="Pick-up location" value="Not provided yet" />
              <DetailRow label="Return location" value="Not provided yet" />
              <DetailRow label="Pick-up date & time" value="Not provided yet" />
              <DetailRow label="Return date & time" value="Not provided yet" />
              <a href="/booking" style={{ display: "inline-block", marginTop: "18px", color: "#08717d", fontSize: "13px", fontWeight: 700 }}>← Back to booking details</a>
            </div>

            <div style={panelStyle}>
              <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 8px" }}>2. Customer information</h2>
              <p style={{ color: "#718087", fontSize: "13px", lineHeight: 1.6, margin: "0 0 18px" }}>The contact information entered during booking will be displayed here for review.</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "15px" }}>
                <div><label style={labelStyle}>Full name</label><input disabled placeholder="Provided during booking" style={inputStyle} /></div>
                <div><label style={labelStyle}>Email address</label><input disabled placeholder="Provided during booking" style={inputStyle} /></div>
                <div><label style={labelStyle}>Phone number</label><input disabled placeholder="Provided during booking" style={inputStyle} /></div>
              </div>
            </div>

            <div style={panelStyle}>
              <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 8px" }}>3. Payment</h2>
              <p style={{ color: "#718087", fontSize: "13px", lineHeight: 1.7, margin: "0 0 16px" }}>
                Online card payment will be securely handled by Stripe when payment processing is implemented. This preview does not collect or store card details.
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", background: "#f1f7f8", borderRadius: "9px", padding: "15px" }}>
                <span style={{ width: "38px", height: "38px", borderRadius: "8px", background: "#dceef0", color: "#08717d", display: "grid", placeItems: "center", fontSize: "19px", fontWeight: 800 }}>✓</span>
                <div>
                  <strong style={{ display: "block", color: "#174c58", fontSize: "14px" }}>Secure payment with Stripe</strong>
                  <span style={{ color: "#718087", fontSize: "12px" }}>Payment integration coming later</span>
                </div>
              </div>
            </div>
          </div>

          <aside style={{ ...panelStyle, position: "relative" }}>
            <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 18px" }}>Price summary</h2>
            <DetailRow label="Vehicle rental" value="To be calculated" />
            <DetailRow label="Additional services" value="To be confirmed" />
            <DetailRow label="Delivery / collection" value="To be confirmed" />
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "20px 0 8px", color: "#123c49" }}>
              <strong>Total</strong>
              <strong style={{ fontSize: "20px" }}>To be calculated</strong>
            </div>
            <p style={{ color: "#718087", fontSize: "12px", lineHeight: 1.7, margin: "8px 0 18px" }}>The final price will be calculated from the confirmed vehicle, rental period, and any selected services.</p>
            <button type="button" disabled style={{ width: "100%", padding: "15px", border: 0, borderRadius: "8px", background: "#a9c2c7", color: "#fff", fontSize: "14px", fontWeight: 700, cursor: "not-allowed" }}>
              Confirm & Pay — Coming Soon
            </button>
            <p style={{ color: "#829096", fontSize: "11px", lineHeight: 1.6, textAlign: "center", margin: "13px 0 0" }}>This is a design preview. No reservation or payment will be submitted.</p>
          </aside>
        </div>
      </section>
    </main>
  );
}
