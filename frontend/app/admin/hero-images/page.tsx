"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";

type HeroImage = { id: string; image_url: string; alt_text: string | null; display_order: number; is_active: boolean; created_at: string };
const fieldStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", border: "1px solid #d8e2e4", borderRadius: 4, padding: 11, color: "#263740", background: "#fff", fontSize: 13 };

export default function AdminHeroImagesPage() {
  const [images, setImages] = useState<HeroImage[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [altText, setAltText] = useState("JRIFGH car rental in Morocco");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadImages = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/v1/admin/hero-images", { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "Please sign in as an administrator." : `Could not load hero images (HTTP ${response.status}).`);
      setImages(await response.json());
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load hero images."); }
    finally { setLoading(false); }
  }, []);

  useEffect(function loadHeroImages() {
    let active = true;
    fetch("/api/v1/admin/hero-images", { credentials: "same-origin", cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? "Please sign in as an administrator." : `Could not load hero images (HTTP ${response.status}).`);
        return response.json();
      })
      .then(data => { if (active) setImages(data); })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : "Could not load hero images."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected); setPreview(selected ? URL.createObjectURL(selected) : "");
    setError(""); setNotice("");
  }

  async function saveImage() {
    if (!file) { setError("Choose an image from your device first."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type.toLowerCase())) { setError("Choose a JPEG, PNG, or WebP image."); return; }
    if (file.size < 1 || file.size > 8 * 1024 * 1024) { setError("Choose an image smaller than 8 MB."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const form = new FormData(); form.append("file", file); form.append("alt_text", altText.trim());
      const response = await fetch("/api/v1/admin/hero-images/upload-db", { method: "POST", credentials: "same-origin", body: form });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.detail === "string" ? result.detail : `Upload failed (HTTP ${response.status}).`);
      setFile(null); setPreview("");
      const input = document.getElementById("hero-image-file") as HTMLInputElement | null; if (input) input.value = "";
      setNotice("Hero image saved and activated on the homepage."); await loadImages();
    } catch (err) { setError(err instanceof Error ? err.message : "Hero image could not be saved."); }
    finally { setSaving(false); }
  }

  async function activate(image: HeroImage) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/v1/admin/hero-images/${image.id}`, { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: true, display_order: 0 }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.detail || `Could not activate image (HTTP ${response.status}).`);
      setNotice("Homepage hero image changed."); await loadImages();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not change the hero image."); }
  }

  async function remove(image: HeroImage) {
    if (!window.confirm("Delete this hero image?")) return;
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/v1/admin/hero-images/${image.id}`, { method: "DELETE", credentials: "same-origin" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.detail || `Could not delete image (HTTP ${response.status}).`);
      setNotice("Hero image deleted."); await loadImages();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not delete the hero image."); }
  }

  return <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "42px 7% 70px" }}><div style={{ maxWidth: 1080, margin: "0 auto" }}>
    <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: 10, fontWeight: 800 }}>← BACK TO DASHBOARD</a>
    <header style={{ margin: "22px 0 25px" }}><span className="kicker">ADMINISTRATION / WEBSITE</span><h1 style={{ margin: "4px 0 8px", color: "#1d2730", fontSize: "clamp(29px,4vw,38px)" }}>Homepage Hero Image</h1><p style={{ color: "#66737b", fontSize: 12, lineHeight: 1.7 }}>Upload and preview a new homepage hero image from your iPad. Images are stored in the JRIFGH database; no S3 upload is used.</p></header>
    {notice && <p role="status" style={{ padding: 13, background: "#edf8f1", color: "#23633b", border: "1px solid #cce8d5", borderRadius: 4, fontSize: 12 }}>{notice}</p>}
    {error && <p role="alert" style={{ padding: 13, background: "#fff1f0", color: "#963b32", border: "1px solid #f0ceca", borderRadius: 4, fontSize: 12 }}>{error}</p>}
    <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: 5, padding: 22, marginBottom: 22 }}><h2 style={{ margin: "0 0 15px", color: "#23323a", fontSize: 17 }}>Upload a new hero image</h2>
      <label style={{ display: "grid", gap: 7, color: "#43535b", fontSize: 11, fontWeight: 700 }}>Choose image (JPEG, PNG or WebP; maximum 8 MB)<input id="hero-image-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} style={{ ...fieldStyle, padding: 9 }} /></label>
      <label style={{ display: "grid", gap: 7, marginTop: 14, color: "#43535b", fontSize: 11, fontWeight: 700 }}>Image description<input value={altText} maxLength={255} onChange={event => setAltText(event.target.value)} style={fieldStyle} /></label>
      {preview && <img src={preview} alt="New homepage hero preview" style={{ display: "block", width: "100%", maxHeight: 330, objectFit: "cover", marginTop: 16, borderRadius: 4 }} />}
      <button type="button" disabled={saving || !file} onClick={() => void saveImage()} style={{ marginTop: 17, border: 0, borderRadius: 3, padding: "13px 18px", background: saving || !file ? "#9bb8bc" : "#087c8b", color: "#fff", fontSize: 10, fontWeight: 800 }}>{saving ? "SAVING IMAGE…" : "SAVE & USE ON HOMEPAGE"}</button>
    </section>
    <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: 5, padding: 22 }}><h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: 17 }}>Saved hero images</h2><p style={{ margin: "0 0 16px", color: "#78858b", fontSize: 11 }}>Choose a saved image to make it the homepage hero.</p>
      {loading ? <p style={{ color: "#66737b", fontSize: 12 }}>Loading saved images…</p> : images.length === 0 ? <p style={{ color: "#66737b", fontSize: 12 }}>No uploaded hero images yet. The homepage is using its default image.</p> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,260px),1fr))", gap: 15 }}>{images.map(image => <article key={image.id} style={{ border: "1px solid #e3e9eb", borderRadius: 4, overflow: "hidden" }}><img src={image.image_url} alt={image.alt_text || "JRIFGH homepage hero"} style={{ width: "100%", height: 170, objectFit: "cover" }} /><div style={{ padding: 13 }}><p style={{ margin: "0 0 10px", color: "#43535b", fontSize: 11 }}>{image.alt_text || "Homepage image"}</p><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{image.is_active ? <strong style={{ color: "#23633b", fontSize: 10 }}>ACTIVE ON HOMEPAGE</strong> : <button type="button" onClick={() => void activate(image)} style={{ border: 0, borderRadius: 3, padding: "9px 11px", background: "#087c8b", color: "#fff", fontSize: 9, fontWeight: 800 }}>USE THIS IMAGE</button>}<button type="button" onClick={() => void remove(image)} style={{ border: "1px solid #e5c8c5", borderRadius: 3, padding: "9px 11px", background: "#fff", color: "#963b32", fontSize: 9, fontWeight: 800 }}>DELETE</button></div></div></article>)}</div>}
    </section>
  </div></main>;
}
