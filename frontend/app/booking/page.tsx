const fieldStyle = {
  width: "100%",
  padding: "13px 14px",
  border: "1px solid #d8e2e5",
  borderRadius: "8px",
  background: "#fff",
  color: "#26363d",
  font: "inherit",
  marginTop: "7px",
};

const labelStyle = {
  display: "block",
  color: "#33464e",
  fontSize: "13px",
  fontWeight: 600,
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label style={labelStyle}>{label}{children}</label>;
}

export default function BookingPage() {
  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "58px 20px 48px", textAlign: "center" }}>
        <span className="kicker">LET'S PLAN YOUR JOURNEY</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(34px, 5vw, 48px)", margin: "12px 0" }}>Book Your Rental</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          Share your travel details and preferred vehicle. Our team will review your request and help you arrange your rental.
        </p>
      </section>

      <section style={{ maxWidth: "960px", margin: "0 auto", padding: "42px 20px 72px" }}>
        <div style={{ background: "#fff", border: "1px solid #e1e9eb", borderRadius: "16px", padding: "clamp(20px, 4vw, 38px)", boxShadow: "0 12px 35px rgba(20, 57, 66, 0.06)" }}>
          <div style={{ marginBottom: "28px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>1. Your journey</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>Where and when would you like to collect and return the car?</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
            <Field label="Pick-up location">
              <select defaultValue="" style={fieldStyle}>
                <option value="" disabled>Select pick-up location</option>
                <option>Rabat–Salé Airport</option>
                <option>JRIFGH Office</option>
                <option>Other location (to be arranged)</option>
              </select>
            </Field>
            <Field label="Return location">
              <select defaultValue="" style={fieldStyle}>
                <option value="" disabled>Select return location</option>
                <option>Rabat–Salé Airport</option>
                <option>JRIFGH Office</option>
                <option>Other location (to be arranged)</option>
              </select>
            </Field>
            <Field label="Pick-up date">
              <input type="date" style={fieldStyle} />
            </Field>
            <Field label="Pick-up time">
              <input type="time" style={fieldStyle} />
            </Field>
            <Field label="Return date">
              <input type="date" style={fieldStyle} />
            </Field>
            <Field label="Return time">
              <input type="time" style={fieldStyle} />
            </Field>
          </div>

          <div style={{ borderTop: "1px solid #e8eef0", margin: "32px 0 28px" }} />
          <div style={{ marginBottom: "20px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>2. Choose a vehicle</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>Select the vehicle you are interested in. Final availability will be confirmed by our team.</p>
          </div>
          <Field label="Preferred vehicle">
            <select defaultValue="" style={fieldStyle}>
              <option value="" disabled>Select a vehicle</option>
              <option>Dacia Logan</option>
              <option>Dacia Duster</option>
              <option>Peugeot 208</option>
              <option>Renault Clio 5</option>
              <option>Hyundai Tucson</option>
              <option>Dacia Sandero</option>
              <option>I'm open to recommendations</option>
            </select>
          </Field>

          <div style={{ borderTop: "1px solid #e8eef0", margin: "32px 0 28px" }} />
          <div style={{ marginBottom: "20px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>3. Your contact details</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>We will use these details to follow up about your rental request.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
            <Field label="Full name"><input type="text" placeholder="Your full name" style={fieldStyle} /></Field>
            <Field label="Email address"><input type="email" placeholder="you@example.com" style={fieldStyle} /></Field>
            <Field label="Phone number"><input type="tel" placeholder="Your phone number" style={fieldStyle} /></Field>
          </div>
          <div style={{ marginTop: "20px" }}>
            <Field label="Additional information (optional)">
              <textarea rows={4} placeholder="Flight details, delivery requests, or any questions..." style={{ ...fieldStyle, resize: "vertical" }} />
            </Field>
          </div>

          <div style={{ background: "#f1f7f8", borderRadius: "10px", padding: "16px", marginTop: "26px", color: "#526970", fontSize: "13px", lineHeight: 1.7 }}>
            <strong style={{ color: "#174c58" }}>Please note:</strong> This page is currently a design preview. Your request is not submitted yet, and no vehicle is reserved. Online booking and confirmation will be connected in a later development step.
          </div>
          <button type="button" disabled style={{ marginTop: "22px", width: "100%", padding: "15px", border: 0, borderRadius: "8px", background: "#a9c2c7", color: "#fff", fontSize: "15px", fontWeight: 700, cursor: "not-allowed" }}>
            Booking Request — Coming Soon
          </button>
        </div>
      </section>
    </main>
  );
}
