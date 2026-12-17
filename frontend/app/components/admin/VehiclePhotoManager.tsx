"use client";

import { useCallback, useEffect, useState } from "react";

type VehiclePhoto = {
  id: string;
  vehicle_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
};

type Props = { vehicleId: string };

const panelStyle = {
  background: "#fff",
  border: "1px solid #e3e9eb",
  borderRadius: "5px",
  padding: "22px",
} as const;

const fieldStyle = {
  width: "100%",
  border: "1px solid #dfe7e9",
  borderRadius: "3px",
  padding: "10px 11px",
  color: "#34454d",
  fontSize: "12px",
  background: "#fff",
} as const;

const actionStyle = {
  border: "1px solid #dfe7e9",
  borderRadius: "3px",
  padding: "9px 11px",
  background: "#fff",
  color: "#34454d",
  fontSize: "10px",
  fontWeight: 800,
  cursor: "pointer",
} as const;

// Keep every admin API request, including multipart uploads, on the
// first-party frontend origin. The Next.js proxy forwards the HttpOnly session
// cookie to the API, avoiding browser cross-origin cookie delivery differences.
const API_BASE_URL = "";

async function apiRequest(path: string, init?: RequestInit, baseUrl = API_BASE_URL) {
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
    const responseHeaders = [
      ["server", response.headers.get("server")],
      ["via", response.headers.get("via")],
      ["x-cache", response.headers.get("x-cache")],
      ["content-type", response.headers.get("content-type")],
      ["x-amzn-errortype", response.headers.get("x-amzn-errortype")],
      ["x-amz-cf-id", response.headers.get("x-amz-cf-id")],
      ["x-amzn-requestid", response.headers.get("x-amzn-requestid")],
    ].filter(([, value]) => value).map(([name, value]) => `${name}=${value}`).join("; ");
    const context = responseHeaders ? ` [${responseHeaders}]` : "";
    throw new Error(diagnostic
      ? `Upload request failed (HTTP ${response.status}): ${diagnostic}${context}`
      : `Upload request failed (HTTP ${response.status}); no response body.${context || " No identifying response headers."}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

async function uploadVehicleImage(
  vehicleId: string,
  file: File,
  metadata: { alt_text: string; display_order: number; is_primary: boolean },
) {
  const request = new FormData();
  request.append("content_type", file.type);
  request.append("file_size", String(file.size));
  const intent = await apiRequest(
    `/api/v1/admin/vehicles/${encodeURIComponent(vehicleId)}/photos/upload-url`,
    { method: "POST", body: request },
  ) as { upload_url: string; key: string; content_type: string };

  const uploaded = await fetch(intent.upload_url, {
    method: "PUT",
    headers: {
      "Content-Type": intent.content_type,
      "x-amz-server-side-encryption": "AES256",
    },
    body: file,
  });
  if (!uploaded.ok) {
    const reason = await uploaded.text().catch(() => "");
    throw new Error(`Private image storage rejected the upload (HTTP ${uploaded.status}). ${reason.slice(0, 250)}`);
  }

  const finalize = new FormData();
  finalize.append("key", intent.key);
  finalize.append("content_type", intent.content_type);
  finalize.append("alt_text", metadata.alt_text);
  finalize.append("display_order", String(metadata.display_order));
  finalize.append("is_primary", String(metadata.is_primary));
  return apiRequest(
    `/api/v1/admin/vehicles/${encodeURIComponent(vehicleId)}/photos/finalize-upload`,
    { method: "POST", body: finalize },
  );
}

export default function VehiclePhotoManager({ vehicleId }: Props) {
  const [photos, setPhotos] = useState<VehiclePhoto[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [altText, setAltText] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [makePrimary, setMakePrimary] = useState(false);
  const [uploadAltText, setUploadAltText] = useState("");
  const [uploadDisplayOrder, setUploadDisplayOrder] = useState("0");
  const [uploadPrimary, setUploadPrimary] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest(
        `/api/v1/admin/vehicles/${encodeURIComponent(vehicleId)}/photos`,
      );
      setPhotos(result as VehiclePhoto[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load vehicle photos.");
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    void loadPhotos();
  }, [loadPhotos]);

  async function addPhoto(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(
        `/api/v1/admin/vehicles/${encodeURIComponent(vehicleId)}/photos`,
        {
          method: "POST",
          body: JSON.stringify({
            vehicle_id: vehicleId,
            image_url: imageUrl.trim(),
            alt_text: altText.trim() || null,
            display_order: Number(displayOrder),
            is_primary: makePrimary,
          }),
        },
      );
      setImageUrl("");
      setAltText("");
      setDisplayOrder("0");
      setMakePrimary(false);
      setNotice("Photo added.");
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add photo.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadPhoto(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fileInput = event.currentTarget.elements.namedItem("upload-file") as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file) {
      setError("Choose an image file first.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await uploadVehicleImage(vehicleId, file, {
        alt_text: uploadAltText.trim(),
        display_order: Number(uploadDisplayOrder),
        is_primary: uploadPrimary,
      });
      if (fileInput) fileInput.value = "";
      setUploadAltText("");
      setUploadDisplayOrder("0");
      setUploadPrimary(false);
      setNotice("Image uploaded to private storage.");
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload photo.");
    } finally {
      setSaving(false);
    }
  }

  async function replacePhoto(photo: VehiclePhoto, file: File) {
    if (!window.confirm("Upload this image and replace the selected photo?")) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await uploadVehicleImage(vehicleId, file, {
        alt_text: photo.alt_text || "",
        display_order: photo.display_order,
        is_primary: photo.is_primary,
      });
      await apiRequest(`/api/v1/admin/vehicle-photos/${encodeURIComponent(photo.id)}`, {
        method: "DELETE",
      });
      setNotice("Photo replaced.");
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not replace photo.");
      await loadPhotos();
    } finally {
      setSaving(false);
    }
  }

  async function updateDisplayOrder(photoId: string, value: string) {
    const nextOrder = Number(value);
    if (!Number.isInteger(nextOrder) || nextOrder < 0) {
      setError("Display order must be a whole number of zero or greater.");
      return;
    }
    const current = photos.find((photo) => photo.id === photoId);
    if (!current || current.display_order === nextOrder) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/v1/admin/vehicle-photos/${encodeURIComponent(photoId)}`, {
        method: "PATCH",
        body: JSON.stringify({ display_order: nextOrder }),
      });
      setNotice("Photo order updated.");
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update photo order.");
    }
  }

  async function setPrimary(photoId: string) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/v1/admin/vehicle-photos/${encodeURIComponent(photoId)}`, {
        method: "PATCH",
        body: JSON.stringify({ is_primary: true }),
      });
      setNotice("Primary photo updated.");
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update primary photo.");
    }
  }

  async function deletePhoto(photoId: string) {
    if (!window.confirm("Delete this vehicle photo?")) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/v1/admin/vehicle-photos/${encodeURIComponent(photoId)}`, {
        method: "DELETE",
      });
      setNotice("Photo deleted.");
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete photo.");
    }
  }

  return (
    <section style={panelStyle} aria-labelledby="vehicle-photos-heading">
      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", marginBottom: "14px" }}>
        <h2 id="vehicle-photos-heading" style={{ margin: 0, color: "#23323a", fontSize: "16px" }}>Vehicle photos</h2>
        <button type="button" onClick={() => void loadPhotos()} disabled={loading} style={actionStyle}>
          REFRESH
        </button>
      </div>

      {error && <p role="alert" style={{ margin: "0 0 12px", color: "#a52b2b", fontSize: "12px" }}>{error}</p>}
      {notice && <p role="status" style={{ margin: "0 0 12px", color: "#176b50", fontSize: "12px" }}>{notice}</p>}

      {loading ? (
        <p style={{ color: "#78858b", fontSize: "12px" }}>Loading photos…</p>
      ) : photos.length === 0 ? (
        <p style={{ color: "#78858b", fontSize: "12px" }}>No photos have been added to this vehicle yet.</p>
      ) : (
        <div style={{ display: "grid", gap: "12px", marginBottom: "20px" }}>
          {photos.map((photo) => (
            <article key={photo.id} style={{ display: "grid", gridTemplateColumns: "104px minmax(0, 1fr)", gap: "12px", paddingBottom: "12px", borderBottom: "1px solid #edf1f2" }}>
              <div style={{ width: "104px", height: "78px", background: "#f5f8f8", borderRadius: "4px", overflow: "hidden" }}>
                {/* External image URLs are supplied by the admin and previewed directly. */}
                <img src={photo.image_url} alt={photo.alt_text || "Vehicle"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: "0 0 5px", color: "#34454d", fontSize: "11px", fontWeight: 700, overflowWrap: "anywhere" }}>
                  {photo.alt_text || "Vehicle photo"}
                  {photo.is_primary ? " · PRIMARY" : ""}
                </p>
                <label style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "7px", color: "#879197", fontSize: "9px" }}>
                  DISPLAY ORDER
                  <input type="number" min="0" step="1" defaultValue={photo.display_order} onBlur={(event) => void updateDisplayOrder(photo.id, event.target.value)} style={{ ...fieldStyle, width: "76px", padding: "5px 7px" }} />
                </label>
                <a
                  href={photo.image_url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "block", marginBottom: "9px", color: "#087c8b", fontSize: "10px", overflowWrap: "anywhere" }}
                >
                  {photo.image_url}
                </a>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
                  <label style={{ ...actionStyle, display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    REPLACE
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={saving}
                      aria-label={`Replace ${photo.alt_text || "vehicle"} photo`}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void replacePhoto(photo, file);
                        event.currentTarget.value = "";
                      }}
                      style={{ display: "none" }}
                    />
                  </label>
                  {!photo.is_primary && <button type="button" onClick={() => void setPrimary(photo.id)} style={actionStyle}>MAKE PRIMARY</button>}
                  <button type="button" onClick={() => void deletePhoto(photo.id)} style={{ ...actionStyle, color: "#a52b2b" }}>DELETE</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <form onSubmit={uploadPhoto} style={{ display: "grid", gap: "10px", borderTop: "1px solid #e8edef", paddingTop: "17px", marginBottom: "18px" }}>
        <h3 style={{ margin: 0, color: "#23323a", fontSize: "13px" }}>Upload image to private S3</h3>
        <label style={{ display: "grid", gap: "5px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
          IMAGE FILE (JPEG, PNG, WEBP — MAX 8 MB)
          <input name="upload-file" required type="file" accept="image/jpeg,image/png,image/webp" style={fieldStyle} />
        </label>
        <label style={{ display: "grid", gap: "5px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
          ALT TEXT
          <input maxLength={255} value={uploadAltText} onChange={(event) => setUploadAltText(event.target.value)} placeholder="Front view of the vehicle" style={fieldStyle} />
        </label>
        <label style={{ display: "grid", gap: "5px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
          DISPLAY ORDER
          <input required type="number" min="0" step="1" value={uploadDisplayOrder} onChange={(event) => setUploadDisplayOrder(event.target.value)} style={fieldStyle} />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#34454d", fontSize: "11px" }}>
          <input type="checkbox" checked={uploadPrimary} onChange={(event) => setUploadPrimary(event.target.checked)} />
          Set uploaded image as primary
        </label>
        <button type="submit" disabled={saving} style={{ ...actionStyle, border: 0, background: "#087c8b", color: "#fff", padding: "12px", opacity: saving ? 0.65 : 1 }}>
          {saving ? "UPLOADING…" : "UPLOAD PHOTO"}
        </button>
      </form>

      <form onSubmit={addPhoto} style={{ display: "grid", gap: "10px", borderTop: "1px solid #e8edef", paddingTop: "17px" }}>
        <h3 style={{ margin: 0, color: "#23323a", fontSize: "13px" }}>Add a photo</h3>
        <label style={{ display: "grid", gap: "5px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
          IMAGE PATH OR URL
          <input required type="text" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="/vehicles/your-photo.jpeg or https://…" style={fieldStyle} />
        </label>
        <label style={{ display: "grid", gap: "5px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
          ALT TEXT (OPTIONAL)
          <input maxLength={255} value={altText} onChange={(event) => setAltText(event.target.value)} placeholder="Front view of the vehicle" style={fieldStyle} />
        </label>
        <label style={{ display: "grid", gap: "5px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>
          DISPLAY ORDER
          <input required type="number" min="0" step="1" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} style={fieldStyle} />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#34454d", fontSize: "11px" }}>
          <input type="checkbox" checked={makePrimary} onChange={(event) => setMakePrimary(event.target.checked)} />
          Set as primary photo
        </label>
        <button type="submit" disabled={saving || !imageUrl.trim()} style={{ ...actionStyle, border: 0, background: "#087c8b", color: "#fff", padding: "12px", opacity: saving ? 0.65 : 1 }}>
          {saving ? "ADDING…" : "ADD PHOTO"}
        </button>
      </form>
    </section>
  );
}
