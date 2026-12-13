"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/v1/auth/password-reset/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        throw new Error("Unable to process your request. Please try again.");
      }

      setMessage("If an account exists for that email, a password reset link has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const fieldStyle = {
    width: "100%", padding: "12px", border: "1px solid #dce5e7",
    borderRadius: "3px", fontSize: "12px", background: "#fff",
  };

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">ACCOUNT RECOVERY</span>
          <h2>Forgot Your Password?</h2>
          <p>Enter your email address and we’ll send you a password reset link.</p>
        </div>
        <div style={{ maxWidth: "460px", margin: "0 auto", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "30px" }}>
          <form onSubmit={handleSubmit}>
            <label style={{ display: "grid", gap: "7px", fontSize: "11px", fontWeight: 700 }}>
              Email address
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={fieldStyle} />
            </label>
            {message && <p role="status" style={{ marginTop: "16px", color: "#087c8b", fontSize: "12px" }}>{message}</p>}
            {error && <p role="alert" style={{ marginTop: "16px", color: "#963b32", fontSize: "12px" }}>{error}</p>}
            <button type="submit" className="primary-btn" disabled={loading} style={{ width: "100%", border: 0, cursor: "pointer", marginTop: "22px" }}>
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
          <p style={{ fontSize: "11px", textAlign: "center", marginTop: "20px" }}>
            <Link href="/sign-in" style={{ color: "#087c8b", fontWeight: 800 }}>Back to Sign In</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
