"use client";

import { useEffect, useState } from "react";

type HeroText = { tagline: string; headline: string; description: string };
const defaults: HeroText = {
  tagline: "RENT. EXPLORE. EXPERIENCE.",
  headline: "YOUR JOURNEY. YOUR MOROCCO.",
  description: "Discover Morocco with the freedom of your own car. Choose the right vehicle, pick your location and enjoy the road.",
};
const fieldStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", border: "1px solid #d8e2e4", borderRadius: 4, padding: 12, color: "#263740", background: "#fff", fontSize: 14 };

export default function HomepageHeroTextClient() {
  const [content, setContent] = useState<HeroText>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/homepage-content", { credentials: "same-origin", cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "Please sign in as an administrator." : `Could not load homepage text (HTTP ${response.status}).`);
        return response.json();
      })
      .then(data => { if (active) setContent({ tagline: data.tagline, headline: data.headline, description: data.description }); })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : "Could not load homepage text."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function save() {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/v1/admin/homepage-content", {
        method: "PUT", credentials: "same-origin",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(content),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.detail === "string" ? result.detail : `Could not save homepage text (HTTP ${response.status}).`);
      setNotice("Homepage text saved successfully.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save homepage text."); }
    finally { setSaving(false); }
  }

  return <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "42px 7% 70px" }}><div style={{ maxWidth: 900, margin: "0 auto" }}>
    <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: 10, fontWeight: 800 }}>← BACK TO DASHBOARD</a>
    <header style={{ margin: "22px 0 25px" }}><span className="kicker">ADMINISTRATION / WEBSITE</span><h1 style={{ margin: "4px 0 8px", color: "#1d2730", fontSize: "clamp(29px,4vw,38px)" }}>Homepage Hero Text</h1><p style={{ color: "#66737b", fontSize: 12, lineHeight: 1.7 }}>Edit the three text areas displayed beside your homepage hero image. Your image settings are managed separately.</p></header>
    {notice && <p role="status" style={{ padding: 13, background: "#edf8f1", color: "#23633b", border: "1px solid #cce8d5", borderRadius: 4, fontSize: 12 }}>{notice}</p>}
    {error && <p role="alert" style={{ padding: 13, background: "#fff1f0", color: "#963b32", border: "1px solid #f0ceca", borderRadius: 4, fontSize: 12 }}>{error}</p>}
    <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: 5, padding: 22, display: "grid", gap: 18 }}>
      <label style={{ display: "grid", gap: 7, color: "#43535b", fontSize: 11, fontWeight: 700 }}>TOP TAGLINE<input disabled={loading} maxLength={120} value={content.tagline} onChange={e => setContent({ ...content, tagline: e.target.value })} style={fieldStyle} /></label>
      <label style={{ display: "grid", gap: 7, color: "#43535b", fontSize: 11, fontWeight: 700 }}>MAIN HEADLINE<input disabled={loading} maxLength={180} value={content.headline} onChange={e => setContent({ ...content, headline: e.target.value })} style={fieldStyle} /></label>
      <label style={{ display: "grid", gap: 7, color: "#43535b", fontSize: 11, fontWeight: 700 }}>DESCRIPTION<textarea disabled={loading} maxLength={1000} rows={4} value={content.description} onChange={e => setContent({ ...content, description: e.target.value })} style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.6 }} /></label>
      <button type="button" disabled={loading || saving} onClick={() => void save()} style={{ justifySelf: "start", border: 0, borderRadius: 3, padding: "13px 20px", background: loading || saving ? "#9bb8bc" : "#087c8b", color: "#fff", fontSize: 10, fontWeight: 800 }}>{loading ? "LOADING…" : saving ? "SAVING…" : "SAVE HOMEPAGE TEXT"}</button>
    </section>
  </div></main>;
}
