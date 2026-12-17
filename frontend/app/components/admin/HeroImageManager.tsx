"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type HeroImage = {
  id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
};

const fieldStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #d8e2e4",
  borderRadius: "4px",
  padding: "10px 11px",
  color: "#34454d",
  background: "#fff",
  fontSize: "12px",
};

const buttonStyle: React.CSSProperties = {
  border: "1px solid #dfe7e9",
  borderRadius: "3px",
  padding: "9px 11px",
  background: "#fff",
  color: "#34454d",
  fontSize: "10px",
  fontWeight: 800,
  cursor: "pointer",
};

// Keep normal admin API requests on the first-party frontend origin.
const API_BASE_URL = "";
const API_UPLOAD_BASE_URL = process.env.NODE_ENV === "production" ? "https://api.jrifghcar.com" : "";
// Send multipart files directly to the API. Amplify's CloudFront edge rejects
// these upload POSTs before the Next.js proxy can forward them. The API accepts
// the shared .jrifghcar.com admin cookie and has production CORS enabled.
const API_UPLOAD_BASE_URL = process.env.NODE_ENV === "production"
  ? "https://api.jrifghcar.com"
  : "";

async function apiRequest(
  path: string,
  init?: RequestInit,
  baseUrl = API_BASE_URL,
) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => "");
    let detail = "";
    try {
      const body = JSON.parse(responseText);
      detail = typeof body?.detail === "string"
        ? body.detail
        : typeof body?.message === "string"
          ? body.message
          : responseText;
    } catch {
      detail = responseText;
    }
    const diagnostic = detail.trim().replace(/\\s+/g, " ").slice(0, 500);
    throw new Error(diagnostic
      ? `Upload request failed (HTTP ${response.status}): ${diagnostic}`
      : `Upload request failed (HTTP ${response.status}); the server returned no error details.`);
  }

  if (response.status === 204) return null;
  return response.json();
}

export default function HeroImageManager() {
  const [images, setImages] = useState<HeroImage[]>([]);
  const [altText, setAltText] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadImages = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/api/v1/admin/hero-images");
      setImages((result as HeroImage[]).sort((a, b) => a.display_order - b.display_order));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load homepage images.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadImages(); }, [loadImages]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("hero-file") as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      setError("Choose an image file first.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    const form = new FormData();
    form.append("file", file);
    form.append("alt_text", altText.trim());
    form.append("display_order", displayOrder);
    form.append("is_active", String(active));
    try {
      await apiRequest("/api/v1/admin/hero-images/upload", { method: "POST", body: form }, API_UPLOAD_BASE_URL);
      if (input) input.value = "";
      setAltText("");
      setDisplayOrder(String(images.length));
      setNotice("Homepage image uploaded to private storage.");
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload homepage image.");
    } finally {
      setSaving(false);
    }
  }

  async function updateImage(id: string, updates: Partial<Pick<HeroImage, "alt_text" | "display_order" | "is_active">>, message: string) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/v1/admin/hero-images/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      setNotice(message);
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update homepage image.");
    }
  }

  async function replaceImage(image: HeroImage, file: File) {
    if (!window.confirm("Upload this image and replace the selected homepage image?")) return;
    setSaving(true);
    setError("");
    setNotice("");
    const form = new FormData();
    form.append("file", file);
    form.append("alt_text", image.alt_text || "");
    form.append("display_order", String(image.display_order));
    form.append("is_active", String(image.is_active));
    try {
      await apiRequest("/api/v1/admin/hero-images/upload", { method: "POST", body: form }, API_UPLOAD_BASE_URL);
      await apiRequest(`/api/v1/admin/hero-images/${encodeURIComponent(image.id)}`, { method: "DELETE" });
      setNotice("Homepage image replaced.");
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not replace homepage image.");
      await loadImages();
    } finally {
      setSaving(false);
    }
  }

  async function deleteImage(image: HeroImage) {
    if (!window.confirm("Delete this homepage image?")) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/v1/admin/hero-images/${encodeURIComponent(image.id)}`, { method: "DELETE" });
      setNotice("Homepage image deleted.");
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete homepage image.");
    }
  }

  return (
    <section style={{ background: "#f5f8f8", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginTop: "28px" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 26px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Homepage Hero Images</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Manage the main homepage hero image. Images are stored privately in Amazon S3.</p>
          </div>
          <button type="button" onClick={() => void loadImages()} disabled={loading} style={buttonStyle}>REFRESH</button>
        </div>

        {error && <p role="alert" style={{ padding: "13px 15px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}
        {notice && <p role="status" style={{ padding: "13px 15px", background: "#edf8f1", border: "1px solid #cce8d5", color: "#23633b", borderRadius: "4px", fontSize: "12px" }}>{notice}</p>}

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", marginBottom: "22px" }}>
          <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "17px" }}>Upload a homepage image</h2>
          <p style={{ margin: "0 0 18px", color: "#78858b", fontSize: "11px", lineHeight: 1.7 }}>Accepted formats: JPEG, PNG, or WebP. Maximum file size: 8 MB. The lowest display order is shown first.</p>
          <form onSubmit={upload} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: "13px", alignItems: "end" }}>
            <label style={{ display: "grid", gap: "6px", color: "#43535b", fontSize: "10px", fontWeight: 700 }}>
              IMAGE FILE
              <input name="hero-file" required type="file" accept="image/jpeg,image/png,image/webp" style={fieldStyle} />
            </label>
            <label style={{ display: "grid", gap: "6px", color: "#43535b", fontSize: "10px", fontWeight: 700 }}>
              ALT TEXT
              <input maxLength={255} value={altText} onChange={(event) => setAltText(event.target.value)} placeholder="Describe the image" style={fieldStyle} />
            </label>
            <label style={{ display: "grid", gap: "6px", color: "#43535b", fontSize: "10px", fontWeight: 700 }}>
              DISPLAY ORDER
              <input type="number" min="0" step="1" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} style={fieldStyle} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#34454d", fontSize: "11px", padding: "10px 0" }}>
              <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
              Active on homepage
            </label>
            <button type="submit" disabled={saving} style={{ ...buttonStyle, border: 0, background: "#087c8b", color: "#fff", padding: "12px", opacity: saving ? .65 : 1 }}>{saving ? "UPLOADING…" : "UPLOAD IMAGE"}</button>
          </form>
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
          <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Saved hero images</h2>
          <p style={{ margin: "0 0 18px", color: "#879197", fontSize: "10px" }}>The first active image by display order is used in the homepage hero area.</p>
          {loading ? <p style={{ color: "#78858b", fontSize: "12px" }}>Loading images…</p> : images.length === 0 ? (
            <p style={{ color: "#78858b", fontSize: "12px" }}>No homepage images have been uploaded yet. The homepage will continue using its existing local fallback image.</p>
          ) : (
            <div style={{ display: "grid", gap: "16px" }}>
              {images.map((image) => (
                <article key={image.id} style={{ display: "grid", gridTemplateColumns: "minmax(130px, 240px) minmax(0, 1fr)", gap: "16px", paddingBottom: "16px", borderBottom: "1px solid #edf1f2" }}>
                  <img src={image.image_url} alt={image.alt_text || "Homepage hero"} style={{ width: "100%", aspectRatio: "16 / 10", objectFit: "cover", borderRadius: "4px", background: "#f5f8f8" }} />
                  <div style={{ minWidth: 0, display: "grid", gap: "10px", alignContent: "start" }}>
                    <strong style={{ color: "#34454d", fontSize: "12px" }}>{image.alt_text || "Homepage image"} · {image.is_active ? "ACTIVE" : "DISABLED"}</strong>
                    <label style={{ display: "grid", gap: "5px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
                      ALT TEXT
                      <input defaultValue={image.alt_text || ""} maxLength={255} onBlur={(event) => {
                        if (event.target.value !== (image.alt_text || "")) void updateImage(image.id, { alt_text: event.target.value || null }, "Image description saved.");
                      }} style={fieldStyle} />
                    </label>
                    <label style={{ display: "grid", gridTemplateColumns: "auto minmax(70px, 110px)", alignItems: "center", gap: "10px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
                      DISPLAY ORDER
                      <input type="number" min="0" step="1" defaultValue={image.display_order} onBlur={(event) => {
                        const next = Number(event.target.value);
                        if (Number.isInteger(next) && next >= 0 && next !== image.display_order) void updateImage(image.id, { display_order: next }, "Image order updated.");
                      }} style={fieldStyle} />
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#34454d", fontSize: "11px" }}>
                      <input type="checkbox" checked={image.is_active} onChange={(event) => void updateImage(image.id, { is_active: event.target.checked }, event.target.checked ? "Image enabled." : "Image disabled.")} />
                      Show on homepage
                    </label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      <label style={buttonStyle}>
                        REPLACE IMAGE
                        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={saving} aria-label="Replace homepage image" onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void replaceImage(image, file);
                          event.currentTarget.value = "";
                        }} style={{ display: "none" }} />
                      </label>
                      <button type="button" disabled={saving} onClick={() => void deleteImage(image)} style={{ ...buttonStyle, color: "#a52b2b" }}>DELETE</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
