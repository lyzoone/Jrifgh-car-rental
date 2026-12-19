

"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import VehiclePhotoManager from "@/app/components/admin/VehiclePhotoManager";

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

function toForm(vehicle: Vehicle): VehicleForm {
  return {
    name: vehicle.name,
    brand: vehicle.brand,
    model: vehicle.model,
    category: vehicle.category,
    year: vehicle.year == null ? "" : String(vehicle.year),
    doors: String(vehicle.doors),
    daily_rate: String(vehicle.daily_rate),
    transmission: vehicle.transmission,
    fuel_type: vehicle.fuel_type,
    seats: String(vehicle.seats),
    luggage_capacity: String(vehicle.luggage_capacity),
    description: vehicle.description ?? "",
    availability_status: vehicle.availability_status,
  };
}

async function readError(response: Response) {
  const result = await response.json().catch(() => null);
  if (typeof result?.detail === "string") return result.detail;
  return `Request failed (HTTP ${response.status}).`;
}

function AdminVehicleDetailsContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<VehicleForm | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadVehicle = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/admin/vehicles/${encodeURIComponent(id)}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Please sign in with an administrator account to manage vehicles.");
        }
        throw new Error(await readError(response));
      }
      const result: Vehicle = await response.json();
      setVehicle(result);
      setForm(toForm(result));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this vehicle.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadVehicle();
  }, [loadVehicle]);

  function updateField<K extends keyof VehicleForm>(key: K, value: VehicleForm[K]) {
    setForm((previous) => previous ? { ...previous, [key]: value } : previous);
  }

  async function saveChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      category: form.category.trim(),
      year: form.year.trim() ? Number(form.year) : null,
      doors: Number(form.doors),
      daily_rate: Number(form.daily_rate),
      transmission: form.transmission,
      fuel_type: form.fuel_type,
      seats: Number(form.seats),
      luggage_capacity: Number(form.luggage_capacity),
      description: form.description.trim() || null,
      availability_status: form.availability_status,
    };

    try {
      const response = await fetch(`/api/v1/admin/vehicles/${encodeURIComponent(id)}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await readError(response));
      const updated: Vehicle = await response.json();
      setVehicle(updated);
      setForm(toForm(updated));
      setEditing(false);
      setNotice("Vehicle details saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save vehicle changes.");
    } finally {
      setSaving(false);
    }
  }

  function cancelEditing() {
    if (vehicle) setForm(toForm(vehicle));
    setEditing(false);
    setError("");
  }

  const displayValue = (value: string | number | null | undefined) =>
    value === null || value === undefined || value === "" ? "—" : String(value);

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1080px", margin: "0 auto" }}>
        <a href="/admin/vehicles" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO VEHICLES</a>

        {loading ? (
          <p style={{ padding: "35px 0", color: "#66737b", fontSize: "13px" }}>Loading vehicle details…</p>
        ) : !vehicle || !form ? (
          <section style={{ marginTop: "22px", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "25px" }}>Vehicle could not be loaded</h1>
            <p style={{ color: "#963b32", fontSize: "12px" }}>{error || "This vehicle may no longer exist."}</p>
            <button type="button" onClick={() => void loadVehicle()} style={{ border: 0, borderRadius: "3px", padding: "11px 15px", background: "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>TRY AGAIN</button>
          </section>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
              <div>
                <span className="kicker">ADMINISTRATION / FLEET</span>
                <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>{vehicle.name}</h1>
                <p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>{vehicle.brand} {vehicle.model} · Vehicle reference: {vehicle.id}</p>
              </div>
              {!editing && <button type="button" onClick={() => { setEditing(true); setError(""); setNotice(""); }} style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>EDIT VEHICLE</button>}
            </div>

            {notice && <p role="status" style={{ padding: "13px 15px", background: "#edf8f1", border: "1px solid #cce8d5", color: "#23633b", borderRadius: "4px", fontSize: "12px" }}>{notice}</p>}
            {error && <p role="alert" style={{ padding: "13px 15px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(260px, .8fr)", gap: "18px", alignItems: "start" }}>
              <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", marginBottom: "18px" }}>
                  <h2 style={{ margin: 0, color: "#23323a", fontSize: "17px" }}>{editing ? "Edit vehicle information" : "Vehicle information"}</h2>
                  {!editing && <span style={{ color: "#087c8b", fontSize: "9px", fontWeight: 800 }}>SAVED IN DATABASE</span>}
                </div>

                {editing ? (
                  <form onSubmit={saveChanges}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))", gap: "15px" }}>
                      <label style={labelStyle}>Fleet display name<input required maxLength={100} value={form.name} onChange={(event) => updateField("name", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Brand<input required maxLength={50} value={form.brand} onChange={(event) => updateField("brand", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Model<input required maxLength={50} value={form.model} onChange={(event) => updateField("model", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Category<input required maxLength={50} value={form.category} onChange={(event) => updateField("category", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Year (optional)<input type="number" min="1" max="2100" value={form.year} onChange={(event) => updateField("year", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Doors<input required type="number" min="1" value={form.doors} onChange={(event) => updateField("doors", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Daily rental rate (MAD)<input required type="number" min="0" step="0.01" value={form.daily_rate} onChange={(event) => updateField("daily_rate", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Transmission<select value={form.transmission} onChange={(event) => updateField("transmission", event.target.value)} style={fieldStyle}><option>Manual</option><option>Automatic</option></select></label>
                      <label style={labelStyle}>Fuel type<select value={form.fuel_type} onChange={(event) => updateField("fuel_type", event.target.value)} style={fieldStyle}><option>Diesel</option><option>Petrol</option><option>Hybrid</option><option>Electric</option></select></label>
                      <label style={labelStyle}>Seats<input required type="number" min="1" value={form.seats} onChange={(event) => updateField("seats", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Luggage capacity (bags)<input required type="number" min="0" value={form.luggage_capacity} onChange={(event) => updateField("luggage_capacity", event.target.value)} style={fieldStyle} /></label>
                      <label style={labelStyle}>Availability<select value={form.availability_status} onChange={(event) => updateField("availability_status", event.target.value as Vehicle["availability_status"])} style={fieldStyle}><option>Available</option><option>Rented</option><option>Maintenance</option></select></label>
                    </div>
                    <label style={{ ...labelStyle, marginTop: "15px" }}>Description (optional)<textarea rows={4} value={form.description} onChange={(event) => updateField("description", event.target.value)} style={{ ...fieldStyle, resize: "vertical" }} /></label>
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: "9px", flexWrap: "wrap", marginTop: "20px" }}>
                      <button type="button" onClick={cancelEditing} disabled={saving} style={{ border: "1px solid #d8e2e4", borderRadius: "3px", padding: "12px 16px", background: "#fff", color: "#52636b", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>CANCEL</button>
                      <button type="submit" disabled={saving} style={{ border: 0, borderRadius: "3px", padding: "12px 18px", background: saving ? "#9bb8bc" : "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "SAVING…" : "SAVE CHANGES"}</button>
                    </div>
                  </form>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "19px" }}>
                    {[
                      ["Fleet display name", vehicle.name],
                      ["Brand", vehicle.brand],
                      ["Model", vehicle.model],
                      ["Category", vehicle.category],
                      ["Year", displayValue(vehicle.year)],
                      ["Daily rental price", `${vehicle.daily_rate} MAD`],
                      ["Transmission", vehicle.transmission],
                      ["Fuel type", vehicle.fuel_type],
                      ["Number of doors", vehicle.doors],
                      ["Number of seats", vehicle.seats],
                      ["Luggage capacity", vehicle.luggage_capacity],
                      ["Availability", vehicle.availability_status],
                      ["Description", displayValue(vehicle.description)],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p style={{ margin: "0 0 6px", color: "#879197", fontSize: "9px", fontWeight: 800, letterSpacing: ".5px" }}>{String(label).toUpperCase()}</p>
                        <p style={{ margin: 0, color: "#34454d", fontSize: "12px", lineHeight: 1.7, overflowWrap: "anywhere" }}>{value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <aside style={{ display: "grid", gap: "16px" }}>
                <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                  <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "16px" }}>Vehicle management</h2>
                  <p style={{ margin: 0, color: "#78858b", fontSize: "11px", lineHeight: 1.7 }}>Use Edit Vehicle to update the saved details, daily rate, or availability. Changes are saved to the existing vehicle record.</p>
                  {!editing && <button type="button" onClick={() => { setEditing(true); setError(""); setNotice(""); }} style={{ width: "100%", marginTop: "14px", border: 0, borderRadius: "3px", padding: "12px", background: "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>EDIT DETAILS & AVAILABILITY</button>}
                </div>
                <VehiclePhotoManager vehicleId={vehicle.id} />
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}


export default function AdminVehicleDetailsPage() {
  return (
    <Suspense fallback={<main style={{ padding: "48px 7%", minHeight: "75vh" }}>Loading vehicle details...</main>}>
      <AdminVehicleDetailsContent />
    </Suspense>
  );
}
