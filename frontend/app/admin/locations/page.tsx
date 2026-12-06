"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type Location = {
  id: string;
  name: string;
  location_type: "Office" | "Airport" | "Other";
  address: string;
  city: string;
  country: string;
  pickup_available: boolean;
  return_available: boolean;
  is_active: boolean;
  meeting_instructions: string | null;
};

type LocationForm = {
  name: string;
  location_type: Location["location_type"];
  address: string;
  city: string;
  country: string;
  pickup_available: boolean;
  return_available: boolean;
  meeting_instructions: string;
  is_active?: boolean;
};

const emptyForm: LocationForm = {
  name: "",
  location_type: "Office",
  address: "",
  city: "",
  country: "Morocco",
  pickup_available: true,
  return_available: true,
  meeting_instructions: "",
  is_active: true,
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

export default function AdminLocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [form, setForm] = useState<LocationForm>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [batchSaving, setBatchSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadLocations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/admin/locations", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Please sign in with an administrator account to manage locations.");
        }
        throw new Error(`Could not load locations (HTTP ${response.status}).`);
      }
      setLocations(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load locations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  function updateField<K extends keyof LocationForm>(key: K, value: LocationForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function startEditing(location: Location) {
    setEditingId(location.id);
    setForm({
      name: location.name,
      location_type: location.location_type,
      address: location.address,
      city: location.city,
      country: location.country,
      pickup_available: location.pickup_available,
      return_available: location.return_available,
      meeting_instructions: location.meeting_instructions ?? "",
      is_active: location.is_active,
    });
    setShowForm(true);
    setError("");
    setNotice("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        editingId ? `/api/v1/admin/locations/${editingId}` : "/api/v1/admin/locations",
        {
        method: editingId ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          country: form.country.trim(),
          meeting_instructions: form.meeting_instructions.trim() || null,
          is_active: form.is_active,
        }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        const detail = result?.detail;
        throw new Error(
          typeof detail === "string"
            ? detail
            : `Location could not be saved (HTTP ${response.status}). Check the fields and try again.`,
        );
      }
      const saved: Location = await response.json();
      if (editingId) {
        setLocations((previous) => previous.map((item) => item.id === saved.id ? saved : item));
        setNotice(`${saved.name} was updated.`);
      } else {
        setLocations((previous) => [saved, ...previous]);
        setNotice(`${saved.name} was added.`);
      }
      closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Location could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddAirports() {
    setBatchSaving(true);
    setError("");
    setNotice("");

    const airports: LocationForm[] = [
      { name: "Casablanca Mohammed V Airport", location_type: "Airport", address: "Casablanca Mohammed V International Airport, Morocco", city: "Casablanca", country: "Morocco", pickup_available: true, return_available: true, meeting_instructions: "" },
      { name: "Rabat-Salé Airport", location_type: "Airport", address: "Rabat-Salé Airport, Morocco", city: "Rabat", country: "Morocco", pickup_available: true, return_available: true, meeting_instructions: "" },
      { name: "Marrakech Menara Airport", location_type: "Airport", address: "Marrakech Menara Airport, Morocco", city: "Marrakech", country: "Morocco", pickup_available: true, return_available: true, meeting_instructions: "" },
      { name: "Agadir Al Massira Airport", location_type: "Airport", address: "Agadir Al Massira Airport, Morocco", city: "Agadir", country: "Morocco", pickup_available: true, return_available: true, meeting_instructions: "" },
      { name: "Fès-Saïs Airport", location_type: "Airport", address: "Fès-Saïs Airport, Morocco", city: "Fes", country: "Morocco", pickup_available: true, return_available: true, meeting_instructions: "" },
      { name: "Tangier Ibn Battouta Airport", location_type: "Airport", address: "Tangier Ibn Battouta Airport, Morocco", city: "Tangier", country: "Morocco", pickup_available: true, return_available: true, meeting_instructions: "" },
      { name: "Ouarzazate Airport", location_type: "Airport", address: "Ouarzazate Airport, Morocco", city: "Ouarzazate", country: "Morocco", pickup_available: true, return_available: true, meeting_instructions: "" },
    ];

    try {
      const listResponse = await fetch("/api/v1/admin/locations", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!listResponse.ok) {
        throw new Error(listResponse.status === 401 || listResponse.status === 403
          ? "Your Admin session has expired. Sign in again and retry."
          : `Could not check saved locations (HTTP ${listResponse.status}).`);
      }

      const saved: Location[] = await listResponse.json();
      const existingNames = new Set(saved.map((item) => item.name.trim().toLowerCase()));
      const created: Location[] = [];
      const skipped: string[] = [];

      for (const airport of airports) {
        if (existingNames.has(airport.name.toLowerCase())) {
          skipped.push(airport.name);
          continue;
        }

        const response = await fetch("/api/v1/admin/locations", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(airport),
        });

        if (!response.ok) {
          const result = await response.json().catch(() => null);
          const detail = result?.detail;
          throw new Error(
            `Could not add ${airport.name}: ${typeof detail === "string" ? detail : `HTTP ${response.status}`}. ${created.length} airport(s) were added before this error.`,
          );
        }

        const newLocation: Location = await response.json();
        created.push(newLocation);
        existingNames.add(airport.name.toLowerCase());
      }

      setLocations([...created, ...saved]);
      const addedMessage = created.length
        ? `${created.length} airport location(s) added to PostgreSQL`
        : "No new airport locations were needed";
      const skippedMessage = skipped.length
        ? `; already present: ${skipped.join(", ")}`
        : "";
      setNotice(addedMessage + skippedMessage + ".");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add airport locations.");
      await loadLocations();
    } finally {
      setBatchSaving(false);
    }
  }

  const counts = useMemo(() => ({
    offices: locations.filter((item) => item.location_type === "Office").length,
    airports: locations.filter((item) => item.location_type === "Airport").length,
    other: locations.filter((item) => item.location_type === "Other").length,
    active: locations.filter((item) => item.is_active).length,
  }), [locations]);

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Locations</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Manage approved office, airport, pickup, and return locations.</p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button type="button" onClick={handleAddAirports} disabled={batchSaving || loading} style={{ border: "1px solid #087c8b", borderRadius: "3px", padding: "13px 17px", background: "#fff", color: "#087c8b", fontSize: "10px", fontWeight: 800, cursor: batchSaving || loading ? "wait" : "pointer" }}>
              {batchSaving ? "ADDING AIRPORTS..." : "ADD SEVEN AIRPORTS"}
            </button>
            <button type="button" onClick={() => { if (showForm) closeForm(); else { setEditingId(null); setForm(emptyForm); setShowForm(true); } setError(""); setNotice(""); }} style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>
              {showForm ? "CLOSE FORM" : "+ ADD LOCATION"}
            </button>
          </div>
        </div>

        {notice && <p role="status" style={{ padding: "13px 15px", background: "#edf8f1", border: "1px solid #cce8d5", color: "#23633b", borderRadius: "4px", fontSize: "12px" }}>{notice}</p>}
        {error && <p role="alert" style={{ padding: "13px 15px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

        {showForm && (
          <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", marginBottom: "22px" }}>
            <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "18px" }}>{editingId ? "Edit rental location" : "Add a rental location"}</h2>
            <p style={{ margin: "0 0 20px", color: "#78858b", fontSize: "11px", lineHeight: 1.7 }}>Changes are saved to PostgreSQL only when you submit this form.</p>
            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "15px" }}>
                <label style={labelStyle}>Location name<input required maxLength={150} value={form.name} onChange={(event) => updateField("name", event.target.value)} style={fieldStyle} placeholder="JRIFGH Office – Temara" /></label>
                <label style={labelStyle}>Location type<select value={form.location_type} onChange={(event) => updateField("location_type", event.target.value as Location["location_type"])} style={fieldStyle}><option value="Office">Office</option><option value="Airport">Airport</option><option value="Other">Other</option></select></label>
                <label style={labelStyle}>Address<input required value={form.address} onChange={(event) => updateField("address", event.target.value)} style={fieldStyle} placeholder="Temara, Rabat-Salé-Kénitra, Morocco" /></label>
                <label style={labelStyle}>City<input required maxLength={100} value={form.city} onChange={(event) => updateField("city", event.target.value)} style={fieldStyle} placeholder="Temara" /></label>
                <label style={labelStyle}>Country<input required maxLength={100} value={form.country} onChange={(event) => updateField("country", event.target.value)} style={fieldStyle} /></label>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "18px", marginTop: "18px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#43535b", fontSize: "12px" }}><input type="checkbox" checked={form.pickup_available} onChange={(event) => updateField("pickup_available", event.target.checked)} /> Customers can pick up here</label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#43535b", fontSize: "12px" }}><input type="checkbox" checked={form.return_available} onChange={(event) => updateField("return_available", event.target.checked)} /> Customers can return vehicles here</label>
              </div>
              <label style={{ ...labelStyle, marginTop: "16px" }}>Meeting instructions (optional)<textarea rows={2} value={form.meeting_instructions} onChange={(event) => updateField("meeting_instructions", event.target.value)} style={{ ...fieldStyle, resize: "vertical" }} placeholder="Add customer instructions only when confirmed." /></label>
              {editingId && <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#43535b", fontSize: "12px", marginTop: "16px" }}><input type="checkbox" checked={form.is_active} onChange={(event) => updateField("is_active", event.target.checked)} /> Location is active and available to customers</label>}
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap", marginTop: "18px" }}>
                <button type="button" onClick={closeForm} style={{ border: "1px solid #d8e2e4", borderRadius: "3px", padding: "12px 16px", background: "#fff", color: "#52636b", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>CANCEL</button>
                <button type="submit" disabled={saving} style={{ border: 0, borderRadius: "3px", padding: "12px 18px", background: saving ? "#9bb8bc" : "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "SAVING..." : editingId ? "SAVE CHANGES" : "SAVE LOCATION"}</button>
              </div>
            </form>
          </section>
        )}

        <section aria-label="Location overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "14px", marginBottom: "22px" }}>
          {[
            ["Rental offices", counts.offices],
            ["Airport locations", counts.airports],
            ["Other locations", counts.other],
            ["Active locations", counts.active],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "18px" }}>
              <p style={{ margin: "0 0 10px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{String(label).toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "27px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "16px" }}>
            <div>
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Saved Locations</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>Location records stored in PostgreSQL.</p>
            </div>
            <button type="button" onClick={() => void loadLocations()} style={{ border: "1px solid #dfe7e9", borderRadius: "3px", padding: "9px 12px", background: "#fff", color: "#52636b", fontSize: "10px", fontWeight: 700, cursor: "pointer" }}>REFRESH</button>
          </div>
          {loading ? <p style={{ color: "#66737b", fontSize: "12px" }}>Loading locations...</p> : locations.length === 0 ? (
            <p style={{ padding: "25px 10px", textAlign: "center", color: "#66737b", fontSize: "12px" }}>No locations have been added yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: "650px", borderCollapse: "collapse", textAlign: "left" }}>
                <thead><tr style={{ background: "#f5f8f8" }}>{["LOCATION", "TYPE", "CITY / COUNTRY", "PICKUP", "RETURN", "STATUS"].map((heading) => <th key={heading} style={{ padding: "12px 10px", color: "#718087", fontSize: "8px", letterSpacing: ".6px", borderBottom: "1px solid #e3e9eb" }}>{heading}</th>)}<th style={{ padding: "12px 10px", color: "#718087", fontSize: "8px", letterSpacing: ".6px", borderBottom: "1px solid #e3e9eb" }}>ACTION</th></tr></thead>
                <tbody>{locations.map((item) => (
                  <tr key={item.id}>
                    <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#263740", fontSize: "11px", fontWeight: 700 }}><div>{item.name}</div><div style={{ marginTop: "4px", color: "#879197", fontSize: "9px", fontWeight: 400 }}>{item.address}</div></td>
                    <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#52636b", fontSize: "10px" }}>{item.location_type}</td>
                    <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#52636b", fontSize: "10px" }}>{item.city}, {item.country}</td>
                    <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#52636b", fontSize: "10px" }}>{item.pickup_available ? "Yes" : "No"}</td>
                    <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#52636b", fontSize: "10px" }}>{item.return_available ? "Yes" : "No"}</td>
                    <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: item.is_active ? "#23633b" : "#963b32", fontSize: "10px", fontWeight: 700 }}>{item.is_active ? "Active" : "Inactive"}</td>
                    <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2" }}><button type="button" onClick={() => startEditing(item)} style={{ border: "1px solid #087c8b", borderRadius: "3px", padding: "8px 11px", background: "#fff", color: "#087c8b", fontSize: "9px", fontWeight: 800, cursor: "pointer" }}>EDIT</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
