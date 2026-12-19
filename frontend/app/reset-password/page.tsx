"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { useLanguage } from "../components/LanguageProvider";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useLanguage();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token) {
      setError(t("reset.missing"));
      return;
    }
    if (password.length < 12) {
      setError(t("reset.short"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("reset.mismatch"));
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/v1/auth/password-reset/confirm", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result?.detail === "string"
            ? result.detail
            : `Password reset failed (HTTP ${response.status}).`
        );
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("reset.error"));
    } finally {
      setLoading(false);
    }
  }

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px",
    border: "1px solid #dce5e7",
    borderRadius: "3px",
    fontSize: "13px",
    outlineColor: "#087c8b",
    background: "#fff",
  };

  const labelStyle: React.CSSProperties = {
    display: "grid",
    gap: "7px",
    fontSize: "12px",
    fontWeight: 700,
    marginTop: "16px",
  };

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">{t("reset.kicker")}</span>
          <h2>{t("reset.title")}</h2>
          <p>{t("reset.intro")}</p>
        </div>

        <div style={{ maxWidth: "460px", margin: "0 auto", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "30px" }}>
          {success ? (
            <div role="status">
              <h3 style={{ color: "#087c8b" }}>{t("reset.success")}</h3>
              <p style={{ fontSize: "13px", lineHeight: 1.7, marginTop: "12px" }}>
                {t("reset.successText")}
              </p>
              <Link href="/sign-in" className="primary-btn" style={{ display: "block", textAlign: "center", marginTop: "22px" }}>
                {t("reset.goSignIn")}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label style={labelStyle}>
                {t("reset.new")}
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t("reset.hint")}
                  style={fieldStyle}
                />
              </label>

              <label style={labelStyle}>
                {t("reset.confirm")}
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder={t("reset.again")}
                  style={fieldStyle}
                />
              </label>

              {error && (
                <p role="alert" style={{ marginTop: "16px", padding: "12px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>
                  {error}
                </p>
              )}

              <button type="submit" className="primary-btn" disabled={loading || !token} style={{ width: "100%", border: 0, cursor: loading ? "wait" : "pointer", opacity: loading || !token ? 0.7 : 1, marginTop: "22px" }}>
                {loading ? t("reset.updating") : t("reset.button")}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="section"><p>Loading...</p></main>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
