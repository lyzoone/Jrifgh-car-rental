"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../components/LanguageProvider";

type RegisterResult = { message: string };
type LoginResult = { role: "Customer" | "Admin" };

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    if (password.length < 12) {
      setError("Your password must contain at least 12 characters.");
      return;
    }

    setLoading(true);
    try {
      const registrationResponse = await fetch("/api/v1/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        }),
      });
      const registrationResult = await registrationResponse.json().catch(() => null);
      if (!registrationResponse.ok) {
        throw new Error(
          typeof registrationResult?.detail === "string"
            ? registrationResult.detail
            : `Registration failed (HTTP ${registrationResponse.status}). Please check your information.`
        );
      }

      const loginResponse = await fetch("/api/v1/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const loginResult = await loginResponse.json().catch(() => null);
      if (!loginResponse.ok) {
        setNotice("Your account was created successfully, but automatic sign-in is temporarily unavailable. Please try signing in later.");
        return;
      }

      const login = loginResult as LoginResult;
      router.replace(login.role === "Admin" ? "/admin/dashboard" : "/my-account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px",
    border: "1px solid #dce5e7",
    borderRadius: "3px",
    fontSize: "12px",
    outlineColor: "#087c8b",
    background: "#fff",
  };
  const labelStyle: React.CSSProperties = {
    display: "grid",
    gap: "7px",
    fontSize: "11px",
    fontWeight: 700,
    marginTop: "16px",
  };

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">{t("auth.join")}</span>
          <h2>{t("auth.createTitle")}</h2>
          <p>{t("auth.createIntro")}</p>
        </div>

        <div style={{ maxWidth: "520px", margin: "0 auto", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "30px" }}>
          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <label style={{ display: "grid", gap: "7px", fontSize: "11px", fontWeight: 700 }}>
                {t("auth.firstName")}
                <input required name="firstName" autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder={t("auth.firstName")} style={fieldStyle} />
              </label>
              <label style={{ display: "grid", gap: "7px", fontSize: "11px", fontWeight: 700 }}>
                {t("auth.lastName")}
                <input required name="lastName" autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder={t("auth.lastName")} style={fieldStyle} />
              </label>
            </div>

            <label style={labelStyle}>
              {t("auth.email")}
              <input required type="email" name="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" style={fieldStyle} />
            </label>

            <label style={labelStyle}>
              {t("auth.phone")}
              <input required type="tel" name="phone" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+212 ..." style={fieldStyle} />
            </label>

            <label style={labelStyle}>
              {t("auth.password")}
              <input required type="password" name="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t("auth.passwordHint")} style={fieldStyle} />
            </label>

            <label style={labelStyle}>
              {t("auth.confirmPassword")}
              <input required type="password" name="confirmPassword" autoComplete="new-password" minLength={12} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder={t("auth.passwordAgain")} style={fieldStyle} />
            </label>

            {notice && (
              <p role="status" style={{ marginTop: "16px", padding: "12px", background: "#edf8f5", border: "1px solid #b9ded2", color: "#245c4b", borderRadius: "4px", fontSize: "12px" }}>
                {notice} <a href="/sign-in" style={{ color: "#087c8b", fontWeight: 800 }}>{t("auth.goSignIn")}</a>
              </p>
            )}

            {error && (
              <p role="alert" style={{ marginTop: "16px", padding: "12px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>
                {error}
              </p>
            )}

            <button type="submit" className="primary-btn" disabled={loading} style={{ width: "100%", border: 0, cursor: loading ? "wait" : "pointer", opacity: loading ? 0.7 : 1, marginTop: "22px" }}>
              {loading ? t("auth.creating") : t("auth.createButton")}
            </button>
          </form>

          <p style={{ fontSize: "11px", color: "#66737b", textAlign: "center", margin: "20px 0 0" }}>
            {t("auth.already")} <a href="/sign-in" style={{ color: "#087c8b", fontWeight: 800 }}>{t("auth.signIn")}</a>
          </p>
        </div>
      </section>
    </main>
  );
}
