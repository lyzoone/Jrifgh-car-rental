"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../components/LanguageProvider";

type LoginResult = { message: string; role: "Customer" | "Admin" };

// Authenticate through the same-origin Next.js API proxy. This sets the
// session cookie on www.jrifghcar.com and keeps admin requests first-party.
const AUTH_API_BASE_URL = "";

export default function SignInPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${AUTH_API_BASE_URL}/api/v1/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.detail === "string" ? result.detail : `Sign in failed (HTTP ${response.status}). Please check your details.`);
      }
      const login = result as LoginResult;
      router.replace(login.role === "Admin" ? "/admin/dashboard" : "/my-account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const fieldStyle: React.CSSProperties = { width: "100%", padding: "12px", border: "1px solid #dce5e7", borderRadius: "3px", fontSize: "12px", outlineColor: "#087c8b", background: "#fff" };
  const labelStyle: React.CSSProperties = { display: "grid", gap: "7px", fontSize: "11px", fontWeight: 700, marginTop: "16px" };

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">{t("auth.welcome")}</span>
          <h2>{t("auth.signInTitle")}</h2>
          <p>{t("auth.signInIntro")}</p>
        </div>
        <div style={{ maxWidth: "460px", margin: "0 auto", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "30px" }}>
          <form onSubmit={handleSubmit}>
            <label style={labelStyle}>{t("auth.email")}
              <input required type="email" name="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" style={fieldStyle} />
            </label>
            <label style={labelStyle}>{t("auth.password")}
              <input required type="password" name="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" style={fieldStyle} />
            </label>
            <p style={{ textAlign: "right", marginTop: "10px", fontSize: "11px" }}>
              <a href="/forgot-password" style={{ color: "#087c8b", fontWeight: 700 }}>{t("auth.forgot")}</a>
            </p>
            {error && <p role="alert" style={{ marginTop: "16px", padding: "12px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}
            <button type="submit" className="primary-btn" disabled={loading} style={{ width: "100%", border: 0, cursor: loading ? "wait" : "pointer", opacity: loading ? 0.7 : 1, marginTop: "22px" }}>{loading ? t("auth.signingIn") : t("auth.signIn")}</button>
          </form>
          <p style={{ fontSize: "11px", color: "#66737b", textAlign: "center", margin: "20px 0 0" }}>
            {t("auth.new")} <a href="/register" style={{ color: "#087c8b", fontWeight: 800 }}>{t("auth.create")}</a>
          </p>
        </div>
      </section>
    </main>
  );
}
