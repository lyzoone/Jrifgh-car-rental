"use client";

import { FormEvent, useState } from "react";

export default function PrivateAccessPage() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/coming-soon/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Access could not be granted.");
        return;
      }

      window.location.assign("/");
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      padding: 24,
      background: "#edf3f2",
      color: "#17363c",
    }}>
      <form onSubmit={handleSubmit} style={{
        width: "100%",
        maxWidth: 420,
        padding: 32,
        borderRadius: 18,
        background: "#fff",
        boxShadow: "0 18px 55px rgba(20, 55, 60, .10)",
      }}>
        <p style={{ margin: "0 0 10px", color: "#a17d37", fontSize: 12, fontWeight: 800, letterSpacing: 2 }}>
          JRIFGH · PRIVATE PREVIEW
        </p>
        <h1 style={{ margin: "0 0 10px", fontSize: 29 }}>Website access</h1>
        <p style={{ margin: "0 0 24px", color: "#65777a", lineHeight: 1.6 }}>
          Enter your private password to view the full live website.
        </p>
        <label htmlFor="preview-password" style={{ display: "block", marginBottom: 8, fontSize: 14, fontWeight: 700 }}>
          Private password
        </label>
        <input
          id="preview-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          style={{
            boxSizing: "border-box",
            width: "100%",
            padding: "13px 14px",
            border: "1px solid #cbd7d6",
            borderRadius: 9,
            fontSize: 16,
            color: "#17363c",
          }}
        />
        {message && <p role="alert" style={{ color: "#a52b2b", fontSize: 14 }}>{message}</p>}
        <button type="submit" disabled={loading} style={{
          width: "100%",
          marginTop: 18,
          padding: "14px 18px",
          border: 0,
          borderRadius: 9,
          background: "#16464c",
          color: "#fff",
          fontSize: 15,
          fontWeight: 700,
          cursor: loading ? "wait" : "pointer",
          opacity: loading ? .7 : 1,
        }}>
          {loading ? "Checking…" : "Enter website"}
        </button>
      </form>
    </main>
  );
}
