"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type Vehicle = {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  year: number | null;
  doors: number;
  daily_rate: string | number;
  transmission: string;
  fuel_type: string;
  seats: number;
  luggage_capacity: number;
  description: string | null;
  availability_status: "Available" | "Rented" | "Maintenance";
};

type VehicleForm = {
  name: string;
  brand: string;
  model: string;
  category: string;
  year: string;
  doors: string;
  daily_rate: string;
  transmission: string;
  fuel_type: string;
  seats: string;
  luggage_capacity: string;
  description: string;
  availability_status: Vehicle["availability_status"];
};

const emptyForm: VehicleForm = {
  name: "",
  brand: "",
  model: "",
  category: "",
  year: "",
  doors: "4",
  daily_rate: "",
  transmission: "Manual",
  fuel_type: "Diesel",
  seats: "5",
  luggage_capacity: "2",
  description: "",
  availability_status: "Available",
};

const vehicleStatuses: Vehicle["availability_status"][] = [
  "Available",
  "Rented",
  "Maintenance",
];

const fieldStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #d8e2e4",
  borderRadius: "4px",
  padding: "11px 12px",
  color: "#263740",
  background: "#fff",
  fontSize: "13px",
};

const labelStyle: React.CSSProperties = {
  display: "grid",
  gap: "6px",
  color: "#43535b",
  fontSize: "11px",
  fontWeight: 700,
};

async function requestApi<T>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json", ...(init.headers || {}) },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown browser network error";
    throw new Error(`JRIFGH request could not reach the server: ${reason.slice(0, 180)}`);
  }
  const responseText = await response.text();
  let result: (T & { detail?: unknown }) | null = null;
  try {
    result = responseText ? JSON.parse(responseText) as T & { detail?: unknown } : null;
  } catch { result = null; }
  if (!response.ok || !result) {
    const detail = typeof result?.detail === "string" ? result.detail : "";
    throw new Error(detail || `JRIFGH request failed (HTTP ${response.status}).`);
  }
  return result;
}

async function prepareVehiclePhoto(file: File): Promise<File> {
  const maxUploadBytes = 3.5 * 1024 * 1024;
  if (file.size <= maxUploadBytes) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    try {
      await image.decode();
    } catch {
      throw new Error("Your iPad could not open the selected photo for compression. Please choose a JPEG or PNG copy from Photos and try again.");
    }

    const maxDimension = 2200;
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare this photo for upload.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.86, 0.78, 0.7, 0.62, 0.55]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (blob && blob.size <= maxUploadBytes) {
        const baseName = file.name.replace(/\\.[^.]+$/, "") || "vehicle-photo";
        return new File([blob], `${baseName}.jpg`, {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
      }
    }
    throw new Error("This photo is still too large after compression. Please choose a smaller image.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState<VehicleForm>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Vehicles");

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/admin/vehicles", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Please sign in with an administrator account to manage vehicles.");
        }
        throw new Error(`Could not load vehicles (HTTP ${response.status}).`);
      }
      const data: Vehicle[] = await response.json();
      setVehicles(data);
      return true;
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown browser network error";
      setError(
        `Vehicle inventory request failed before a server response. Browser detail: ${reason.slice(0, 160)}. This is the fleet-list request, not the photo-save request.`,
      );
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVehicles();
  }, [loadVehicles]);

  const filteredVehicles = useMemo(() => {
    const term = search.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      const matchesSearch =
        !term ||
        [vehicle.name, vehicle.brand, vehicle.model, vehicle.category]
          .some((value) => value.toLowerCase().includes(term));
      const matchesStatus =
        statusFilter === "All Vehicles" || vehicle.availability_status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [vehicles, search, statusFilter]);

  function updateField<K extends keyof VehicleForm>(key: K, value: VehicleForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function deleteVehicle(vehicle: Vehicle) {
    const confirmed = window.confirm(
      `Delete ${vehicle.name}? This cannot be undone. Vehicles with reservation history cannot be deleted.`,
    );
    if (!confirmed) return;

    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/v1/admin/vehicles/${encodeURIComponent(vehicle.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(
          typeof result?.detail === "string"
            ? result.detail
            : `Vehicle could not be deleted (HTTP ${response.status}).`,
        );
      }
      setVehicles((previous) => previous.filter((item) => item.id !== vehicle.id));
      setNotice(`${vehicle.name} was deleted from your fleet.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vehicle could not be deleted.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    if (!selectedPhoto) {
      setError("Choose a vehicle photo before saving. The first photo is required.");
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      category: form.category.trim(),
      year: form.year ? Number(form.year) : null,
      doors: Number(form.doors),
      daily_rate: Number(form.daily_rate),
      transmission: form.transmission,
      fuel_type: form.fuel_type,
      seats: Number(form.seats),
      luggage_capacity: Number(form.luggage_capacity),
      description: form.description.trim() || null,
      availability_status: form.availability_status,
    };

    let createdVehicle: Vehicle | null = null;
    let pendingUploadKey: string | null = null;
    let photoAttached = false;
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(selectedPhoto.type.toLowerCase())) {
        throw new Error("Please choose a JPEG, PNG, or WebP image.");
      }
      if (selectedPhoto.size < 1 || selectedPhoto.size > 20 * 1024 * 1024) {
        throw new Error("Please choose an image smaller than 20 MB.");
      }

      // One Save action: create the vehicle, upload its selected photo directly
      // to private S3, then attach the photo. Image bytes bypass the Amplify proxy.
      const uploadFile = await prepareVehiclePhoto(selectedPhoto);
      createdVehicle = await requestApi<Vehicle>("/api/v1/admin/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const uploadRequest = new FormData();
      uploadRequest.append("content_type", uploadFile.type);
      uploadRequest.append("file_size", String(uploadFile.size));
      const uploadPlan = await requestApi<{ upload_url: string; key: string; content_type: string }>(
        `/api/v1/admin/vehicles/${encodeURIComponent(createdVehicle.id)}/photos/upload-url`,
        { method: "POST", body: uploadRequest },
      );
      pendingUploadKey = uploadPlan.key;

      const s3Response = await fetch(uploadPlan.upload_url, {
        method: "PUT",
        headers: { "Content-Type": uploadPlan.content_type },
        body: uploadFile,
      });
      if (!s3Response.ok) {
        throw new Error(`Private photo storage rejected the upload (HTTP ${s3Response.status}).`);
      }

      const finalizeRequest = new FormData();
      finalizeRequest.append("key", uploadPlan.key);
      finalizeRequest.append("content_type", uploadPlan.content_type);
      finalizeRequest.append("alt_text", `${payload.name} vehicle photo`);
      finalizeRequest.append("display_order", "0");
      finalizeRequest.append("is_primary", "true");
      await requestApi(
        `/api/v1/admin/vehicles/${encodeURIComponent(createdVehicle.id)}/photos/finalize-upload`,
        { method: "POST", body: finalizeRequest },
      );
      photoAttached = true;
      pendingUploadKey = null;

      const inventoryRefreshed = await loadVehicles();
      setForm(emptyForm);
      setSelectedPhoto(null);
      setShowForm(false);
      setNotice(
        inventoryRefreshed
          ? `${createdVehicle.name} and its primary photo were saved and loaded into your fleet.`
          : `${createdVehicle.name} and its photo were saved. Use Refresh inventory to reload the fleet list.`,
      );
    } catch (err) {
      let message = err instanceof Error ? err.message : "Vehicle could not be saved.";
      if (createdVehicle && !photoAttached) {
        if (pendingUploadKey) {
          try {
            const cleanup = new FormData();
            cleanup.append("key", pendingUploadKey);
            await requestApi(
              `/api/v1/admin/vehicles/${encodeURIComponent(createdVehicle.id)}/photos/pending-upload`,
              { method: "DELETE", body: cleanup },
            );
          } catch {
            message += " The temporary photo could not be removed automatically.";
          }
        }
        try {
          await requestApi(
            `/api/v1/admin/vehicles/${encodeURIComponent(createdVehicle.id)}`,
            { method: "DELETE" },
          );
          await loadVehicles();
        } catch {
          message += " JRIFGH could not automatically remove the incomplete vehicle; check Fleet Inventory before retrying.";
        }
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  const counts = {
    total: vehicles.length,
    available: vehicles.filter((vehicle) => vehicle.availability_status === "Available").length,
    rented: vehicles.filter((vehicle) => vehicle.availability_status === "Rented").length,
    maintenance: vehicles.filter((vehicle) => vehicle.availability_status === "Maintenance").length,
  };

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Vehicles</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Manage your fleet, vehicle details, rental rates, and availability.</p>
          </div>
          <button type="button" onClick={() => { setShowForm((value) => !value); setError(""); setNotice(""); }} style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>
            {showForm ? "CLOSE FORM" : "+ ADD VEHICLE"}
          </button>
        </div>

        {notice && <p role="status" style={{ padding: "13px 15px", background: "#edf8f1", border: "1px solid #cce8d5", color: "#23633b", borderRadius: "4px", fontSize: "12px" }}>{notice}</p>}
        {error && <p role="alert" style={{ padding: "13px 15px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

        {showForm && (
          <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", marginBottom: "22px" }}>
            <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "18px" }}>Add a vehicle</h2>
            <p style={{ margin: "0 0 20px", color: "#78858b", fontSize: "11px", lineHeight: 1.7 }}>Enter the vehicle details and select its first photo. One Save action adds the vehicle and attaches its photo securely. The daily rate is in MAD.</p>
            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "15px" }}>
                <label style={labelStyle}>Fleet display name<input required maxLength={100} value={form.name} onChange={(event) => updateField("name", event.target.value)} placeholder="e.g. Dacia Duster" style={fieldStyle} /></label>
                <label style={labelStyle}>Brand<input required maxLength={50} value={form.brand} onChange={(event) => updateField("brand", event.target.value)} placeholder="e.g. Dacia" style={fieldStyle} /></label>
                <label style={labelStyle}>Model<input required maxLength={50} value={form.model} onChange={(event) => updateField("model", event.target.value)} placeholder="e.g. Duster" style={fieldStyle} /></label>
                <label style={labelStyle}>Category<input required maxLength={50} value={form.category} onChange={(event) => updateField("category", event.target.value)} placeholder="e.g. SUV, Economy, Compact" style={fieldStyle} /></label>
                <label style={labelStyle}>Year (optional)<input type="number" min="1" max="2100" value={form.year} onChange={(event) => updateField("year", event.target.value)} placeholder="e.g. 2024" style={fieldStyle} /></label>
                <label style={labelStyle}>Doors<input required type="number" min="1" value={form.doors} onChange={(event) => updateField("doors", event.target.value)} style={fieldStyle} /></label>
                <label style={labelStyle}>Daily rental rate (MAD)<input required type="number" min="0" step="0.01" value={form.daily_rate} onChange={(event) => updateField("daily_rate", event.target.value)} placeholder="e.g. 350" style={fieldStyle} /></label>
                <label style={labelStyle}>Transmission<select value={form.transmission} onChange={(event) => updateField("transmission", event.target.value)} style={fieldStyle}><option>Manual</option><option>Automatic</option></select></label>
                <label style={labelStyle}>Fuel type<select value={form.fuel_type} onChange={(event) => updateField("fuel_type", event.target.value)} style={fieldStyle}><option>Diesel</option><option>Petrol</option><option>Hybrid</option><option>Electric</option></select></label>
                <label style={labelStyle}>Seats<input required type="number" min="1" value={form.seats} onChange={(event) => updateField("seats", event.target.value)} style={fieldStyle} /></label>
                <label style={labelStyle}>Luggage capacity (bags)<input required type="number" min="0" value={form.luggage_capacity} onChange={(event) => updateField("luggage_capacity", event.target.value)} style={fieldStyle} /></label>
                <label style={labelStyle}>Availability<select value={form.availability_status} onChange={(event) => updateField("availability_status", event.target.value as Vehicle["availability_status"])} style={fieldStyle}><option>Available</option><option>Rented</option><option>Maintenance</option></select></label>
              </div>
              <label style={{ ...labelStyle, marginTop: "15px" }}>Description (optional)<textarea rows={3} value={form.description} onChange={(event) => updateField("description", event.target.value)} placeholder="Describe the vehicle for customers" style={{ ...fieldStyle, resize: "vertical" }} /></label>
              <label style={{ ...labelStyle, marginTop: "15px" }}>Primary vehicle photo (required)
                <input type="file" accept="image/jpeg,image/png,image/webp" required onChange={(event) => setSelectedPhoto(event.currentTarget.files?.[0] ?? null)} style={{ ...fieldStyle, padding: "9px" }} />
                <span style={{ color: "#78858b", fontSize: "10px", fontWeight: 400 }}>JPEG, PNG, or WebP. Maximum original size: 20 MB.</span>
                {selectedPhoto && <span style={{ color: "#087c8b", fontSize: "11px", fontWeight: 700 }}>Selected: {selectedPhoto.name}</span>}
              </label>
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap", marginTop: "18px" }}>
                <button type="button" onClick={() => { setShowForm(false); setForm(emptyForm); }} style={{ border: "1px solid #d8e2e4", borderRadius: "3px", padding: "12px 16px", background: "#fff", color: "#52636b", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>CANCEL</button>
                <button type="submit" disabled={saving} style={{ border: 0, borderRadius: "3px", padding: "12px 18px", background: saving ? "#9bb8bc" : "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "SAVING..." : "SAVE VEHICLE"}</button>
              </div>
            </form>
          </section>
        )}

        <section aria-label="Fleet summary" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Total Vehicles", counts.total],
            ["Available", counts.available],
            ["Currently Rented", counts.rented],
            ["In Maintenance", counts.maintenance],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{String(label).toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
            <div>
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Fleet Inventory</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>Vehicles saved in your PostgreSQL database.</p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <input aria-label="Search vehicles" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search vehicles" style={{ width: "min(100%, 210px)", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "10px 12px", fontSize: "11px", background: "#fff" }} />
              <button type="button" onClick={() => void loadVehicles()} style={{ border: "1px solid #dfe7e9", borderRadius: "3px", padding: "9px 12px", background: "#fff", color: "#52636b", fontSize: "10px", fontWeight: 700, cursor: "pointer" }}>REFRESH</button>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
            {["All Vehicles", ...vehicleStatuses].map((status) => (
              <button key={status} type="button" onClick={() => setStatusFilter(status)} style={{ border: statusFilter === status ? "1px solid #087c8b" : "1px solid #e3e9eb", background: statusFilter === status ? "#eaf5f6" : "#fff", color: statusFilter === status ? "#087c8b" : "#66737b", borderRadius: "3px", padding: "8px 11px", fontSize: "9px", fontWeight: 700, cursor: "pointer" }}>{status}</button>
            ))}
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "700px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead><tr style={{ background: "#f5f8f8" }}>
                {["VEHICLE", "CATEGORY", "DAILY RATE", "TRANSMISSION", "FUEL", "STATUS", "ACTIONS"].map((heading) => (
                  <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} style={{ padding: "35px", textAlign: "center", color: "#78858b", fontSize: "12px" }}>Loading vehicles...</td></tr>
                ) : filteredVehicles.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: "42px 15px", textAlign: "center", borderBottom: "1px solid #e3e9eb" }}>
                    <p style={{ margin: "0 0 7px", color: "#43535b", fontSize: "12px", fontWeight: 700 }}>{vehicles.length === 0 ? "No vehicles added yet" : "No vehicles match this search"}</p>
                    <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>Use Add Vehicle to register your real fleet details.</p>
                  </td></tr>
                ) : filteredVehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#263740", fontSize: "11px", fontWeight: 700 }}><a href={`/admin/vehicles/${encodeURIComponent(vehicle.id)}`} style={{ color: "#087c8b", textDecoration: "none" }}>{vehicle.name}<span style={{ display: "block", marginTop: "4px", color: "#879197", fontSize: "9px", fontWeight: 400 }}>{vehicle.brand} {vehicle.model}{vehicle.year ? ` · ${vehicle.year}` : ""}</span><span style={{ display: "block", marginTop: "5px", color: "#087c8b", fontSize: "8px", fontWeight: 800 }}>VIEW / EDIT VEHICLE →</span></a></td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#66737b", fontSize: "10px" }}>{vehicle.category}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#263740", fontSize: "10px", fontWeight: 700 }}>{vehicle.daily_rate} MAD</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#66737b", fontSize: "10px" }}>{vehicle.transmission}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#66737b", fontSize: "10px" }}>{vehicle.fuel_type}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#66737b", fontSize: "10px" }}>{vehicle.availability_status}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2" }}>
                      <div style={{ display: "flex", gap: "7px", alignItems: "center", flexWrap: "wrap" }}>
                        <button type="button" onClick={() => void deleteVehicle(vehicle)} style={{ border: "1px solid #e7c9c6", borderRadius: "3px", padding: "8px 10px", background: "#fff", color: "#963b32", fontSize: "9px", fontWeight: 800, cursor: "pointer" }}>DELETE</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ marginTop: "18px", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "21px" }}>
          <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "15px" }}>Vehicle availability statuses</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
            {[
              ["Available", "Can be selected for eligible rental dates."],
              ["Rented", "Currently assigned to an active rental."],
              ["Maintenance", "Temporarily unavailable for bookings."],
            ].map(([status, description]) => (
              <div key={status} style={{ border: "1px solid #e8edef", borderRadius: "4px", padding: "13px" }}>
                <p style={{ margin: "0 0 5px", color: "#263740", fontSize: "11px", fontWeight: 800 }}>{status}</p>
                <p style={{ margin: 0, color: "#78858b", fontSize: "10px", lineHeight: 1.6 }}>{description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

