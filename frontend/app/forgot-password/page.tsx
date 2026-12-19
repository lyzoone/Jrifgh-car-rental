"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useLanguage } from "../components/LanguageProvider";

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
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
        throw new Error(t("forgot.error"));
      }

      setMessage(t("forgot.sent"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("forgot.error"));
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
          <span className="kicker">{t("forgot.kicker")}</span>
          <h2>{t("forgot.title")}</h2>
          <p>{t("forgot.intro")}</p>
        </div>
        <div style={{ maxWidth: "460px", margin: "0 auto", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "30px" }}>
          <form onSubmit={handleSubmit}>
            <label style={{ display: "grid", gap: "7px", fontSize: "11px", fontWeight: 700 }}>
              {t("forgot.email")}
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={fieldStyle} />
            </label>
            {message && <p role="status" style={{ marginTop: "16px", color: "#087c8b", fontSize: "12px" }}>{message}</p>}
            {error && <p role="alert" style={{ marginTop: "16px", color: "#963b32", fontSize: "12px" }}>{error}</p>}
            <button type="submit" className="primary-btn" disabled={loading} style={{ width: "100%", border: 0, cursor: "pointer", marginTop: "22px" }}>
              {loading ? t("forgot.sending") : t("forgot.send")}
            </button>
          </form>
          <p style={{ fontSize: "11px", textAlign: "center", marginTop: "20px" }}>
            <Link href="/sign-in" style={{ color: "#087c8b", fontWeight: 800 }}>{t("forgot.back")}</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
