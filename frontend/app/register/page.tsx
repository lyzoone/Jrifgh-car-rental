export default function RegisterPage() {
  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">JOIN JRIFGH</span>
          <h2>Create Your Account</h2>
          <p>Create an account to manage your car rental reservations in one place.</p>
        </div>

        <div style={{ maxWidth: "520px", margin: "0 auto", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "30px" }}>
          <form>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <label style={{ display: "grid", gap: "7px", fontSize: "11px", fontWeight: 700 }}>
                First name
                <input required name="firstName" autoComplete="given-name" placeholder="First name" style={fieldStyle} />
              </label>
              <label style={{ display: "grid", gap: "7px", fontSize: "11px", fontWeight: 700 }}>
                Last name
                <input required name="lastName" autoComplete="family-name" placeholder="Last name" style={fieldStyle} />
              </label>
            </div>

            <label style={labelStyle}>
              Email address
              <input required type="email" name="email" autoComplete="email" placeholder="you@example.com" style={fieldStyle} />
            </label>

            <label style={labelStyle}>
              Phone number
              <input required type="tel" name="phone" autoComplete="tel" placeholder="+212 ..." style={fieldStyle} />
            </label>

            <label style={labelStyle}>
              Password
              <input required type="password" name="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" style={fieldStyle} />
            </label>

            <label style={labelStyle}>
              Confirm password
              <input required type="password" name="confirmPassword" autoComplete="new-password" minLength={8} placeholder="Enter your password again" style={fieldStyle} />
            </label>

            <button type="button" className="primary-btn" style={{ width: "100%", border: 0, cursor: "not-allowed", opacity: 0.65, marginTop: "8px" }} disabled>
              Create Account
            </button>
          </form>

          <p style={{ fontSize: "11px", color: "#66737b", textAlign: "center", margin: "20px 0 0" }}>
            Already have an account? <a href="/sign-in" style={{ color: "#087c8b", fontWeight: 800 }}>Sign in</a>
          </p>
        </div>
        <p style={{ maxWidth: "520px", margin: "18px auto 0", fontSize: "12px", lineHeight: 1.7, color: "#66737b", textAlign: "center" }}>
          Account creation will be enabled after the secure registration API and database are connected. This page does not create or store an account yet.
        </p>
      </section>
    </main>
  );
}

const fieldStyle = {
  width: "100%",
  padding: "12px",
  border: "1px solid #dce5e7",
  borderRadius: "3px",
  fontSize: "12px",
  outlineColor: "#087c8b",
  background: "#fff",
};

const labelStyle = {
  display: "grid",
  gap: "7px",
  fontSize: "11px",
  fontWeight: 700,
  marginTop: "16px",
};
