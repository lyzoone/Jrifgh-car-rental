export default function SignInPage() {
  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">WELCOME BACK</span>
          <h2>Sign In to Your Account</h2>
          <p>Access your reservations and manage your JRIFGH customer profile.</p>
        </div>

        <div style={{ maxWidth: "460px", margin: "0 auto", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "30px" }}>
          <form>
            <label style={labelStyle}>
              Email address
              <input required type="email" name="email" autoComplete="email" placeholder="you@example.com" style={fieldStyle} />
            </label>

            <label style={labelStyle}>
              Password
              <input required type="password" name="password" autoComplete="current-password" placeholder="Enter your password" style={fieldStyle} />
            </label>

            <div style={{ textAlign: "right", marginTop: "12px" }}>
              <span style={{ color: "#879197", fontSize: "11px" }}>Forgot password? (Coming soon)</span>
            </div>

            <button type="button" className="primary-btn" style={{ width: "100%", border: 0, cursor: "not-allowed", opacity: 0.65, marginTop: "22px" }} disabled>
              Sign In
            </button>
          </form>

          <p style={{ fontSize: "11px", color: "#66737b", textAlign: "center", margin: "20px 0 0" }}>
            New to JRIFGH? <a href="/register" style={{ color: "#087c8b", fontWeight: 800 }}>Create an account</a>
          </p>
        </div>
        <p style={{ maxWidth: "460px", margin: "18px auto 0", fontSize: "12px", lineHeight: 1.7, color: "#66737b", textAlign: "center" }}>
          Sign-in will be enabled after secure authentication is implemented in the backend. This page does not authenticate users yet.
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
