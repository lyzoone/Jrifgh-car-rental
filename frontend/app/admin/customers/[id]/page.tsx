"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { Suspense } from "react";

type Customer = {
  id: string; first_name: string; last_name: string; email: string; phone: string;
  date_of_birth: string | null; address: string | null; city: string | null;
  country: string | null; created_at: string; updated_at: string;
};
type Reservation = {
  id: string; reservation_number: string; customer_id: string; vehicle_id: string;
  pickup_location_id: string; return_location_id: string; pickup_datetime: string;
  return_datetime: string; rental_days: number; total_price: string | number;
  currency: string; reservation_status: string;
};
type NamedRecord = { id: string; name: string };

const dateLabel = (value: string | null) => value
  ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
  : "—";
const dateTimeLabel = (value: string) => new Date(value).toLocaleString();
const money = (value: string | number, currency: string) =>
  `${new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;

function AdminCustomerDetailsContent() {
  const params = useParams<{ id: string }>();
  const customerId = params.id;
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [vehicles, setVehicles] = useState<NamedRecord[]>([]);
  const [locations, setLocations] = useState<NamedRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState({
    first_name: "", last_name: "", email: "", phone: "",
    date_of_birth: "", address: "", city: "", country: "",
  });


  useEffect(() => {
    let cancelled = false;
    async function loadDetails() {
      setLoading(true);
      setError("");
      try {
        const urls = [
          `/api/v1/admin/customers/${customerId}`,
          "/api/v1/admin/reservations",
          "/api/v1/admin/vehicles",
          "/api/v1/admin/locations",
        ];
        const responses = await Promise.all(
          urls.map((url) => fetch(url, { cache: "no-store", credentials: "same-origin" }))
        );
        const failed = responses.find((response) => !response.ok);
        if (failed) {
          if (failed.status === 401 || failed.status === 403) {
            throw new Error("Please sign in with an administrator account to view customer details.");
          }
          if (failed.status === 404) throw new Error("This customer record could not be found.");
          throw new Error(`Customer details could not be loaded (HTTP ${failed.status}).`);
        }
        const [customerData, reservationData, vehicleData, locationData] = await Promise.all(
          responses.map((response) => response.json())
        );
        if (!cancelled) {
          setCustomer(customerData);
          setReservations((reservationData as Reservation[]).filter((item) => item.customer_id === customerId));
          setVehicles(vehicleData);
          setLocations(locationData);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Customer details could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (customerId) void loadDetails();
    return () => { cancelled = true; };
  }, [customerId]);


  async function handleSaveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/customers/${customerId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: draft.first_name.trim(),
          last_name: draft.last_name.trim(),
          email: draft.email.trim(),
          phone: draft.phone.trim(),
          date_of_birth: draft.date_of_birth || null,
          address: draft.address.trim() || null,
          city: draft.city.trim() || null,
          country: draft.country.trim() || null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || `Update failed (HTTP ${response.status}).`);
      setCustomer(data as Customer);
      setEditing(false);
      setMessage("Customer information updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Customer update failed.");
    } finally {
      setSaving(false);
    }
  }

  const vehicleById = useMemo(() => new Map(vehicles.map((item) => [item.id, item.name])), [vehicles]);
  const locationById = useMemo(() => new Map(locations.map((item) => [item.id, item.name])), [locations]);

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <a href="/admin/customers" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO CUSTOMERS</a>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Customer Details</h1>
          <p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>Customer profile and complete reservation history.</p>
        </div>
        {message && <p role="status" style={{ padding: "12px 16px", background: "#edf8f5", color: "#246b55", borderRadius: "4px", fontSize: "12px" }}>{message}</p>}
        {error && <p role="alert" style={{ padding: "14px 16px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}
        {loading ? (
          <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "32px", color: "#66737b", fontSize: "12px" }}>Loading customer details…</section>
        ) : customer ? (
          <>
            <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginBottom: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
                <h2 style={{ margin: 0, color: "#23323a", fontSize: "18px" }}>{customer.first_name} {customer.last_name}</h2>
                {!editing && <button type="button" onClick={() => {
                  setDraft({
                    first_name: customer.first_name, last_name: customer.last_name,
                    email: customer.email, phone: customer.phone || "",
                    date_of_birth: customer.date_of_birth?.slice(0, 10) || "",
                    address: customer.address || "", city: customer.city || "",
                    country: customer.country || "",
                  });
                  setError(""); setMessage(""); setEditing(true);
                }} style={{ border: 0, borderRadius: "4px", background: "#087c8b", color: "#fff", padding: "10px 16px", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>EDIT CUSTOMER</button>}
              </div>

              {editing ? (
                <form onSubmit={handleSaveCustomer}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px" }}>
                    {([
                      ["First Name", "first_name", "text"],
                      ["Last Name", "last_name", "text"],
                      ["Email", "email", "email"],
                      ["Phone", "phone", "tel"],
                      ["Date of Birth", "date_of_birth", "date"],
                      ["Street Address", "address", "text"],
                      ["City", "city", "text"],
                      ["Country", "country", "text"],
                    ] as const).map(([label, field, type]) => (
                      <label key={field} style={{ display: "grid", gap: "6px", color: "#718087", fontSize: "10px", fontWeight: 800 }}>
                        {label.toUpperCase()}
                        <input type={type} value={draft[field]}
                          required={["first_name", "last_name", "email", "phone"].includes(field)}
                          onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))}
                          style={{ width: "100%", boxSizing: "border-box", border: "1px solid #d9e2e4", borderRadius: "4px", padding: "11px", color: "#263740", fontSize: "13px", fontWeight: 400 }} />
                      </label>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: "10px", marginTop: "22px", flexWrap: "wrap" }}>
                    <button type="submit" disabled={saving} style={{ border: 0, borderRadius: "4px", background: "#087c8b", color: "#fff", padding: "11px 18px", fontSize: "10px", fontWeight: 800 }}>{saving ? "SAVING…" : "SAVE CHANGES"}</button>
                    <button type="button" disabled={saving} onClick={() => { setEditing(false); setError(""); }} style={{ border: "1px solid #d9e2e4", borderRadius: "4px", background: "#fff", color: "#43535b", padding: "11px 18px", fontSize: "10px", fontWeight: 800 }}>CANCEL</button>
                  </div>
                </form>
              ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "20px" }}>
                {[
                  ["Email", customer.email], ["Phone", customer.phone || "—"],
                  ["Date of Birth", dateLabel(customer.date_of_birth)], ["Address", customer.address || "—"],
                  ["City", customer.city || "—"], ["Country", customer.country || "—"],
                  ["Customer Since", dateLabel(customer.created_at)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p style={{ margin: "0 0 6px", color: "#879197", fontSize: "9px", fontWeight: 800, letterSpacing: ".6px" }}>{label.toUpperCase()}</p>
                    <p style={{ margin: 0, color: "#263740", fontSize: "12px", overflowWrap: "anywhere" }}>{value}</p>
                  </div>
                ))}
              </div>
              )}

            </section>
            <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
                <h2 style={{ margin: 0, color: "#23323a", fontSize: "18px" }}>Reservation History</h2>
                <span style={{ color: "#66737b", fontSize: "11px" }}>{reservations.length} reservation(s)</span>
              </div>
              {reservations.length === 0 ? (
                <p style={{ margin: 0, padding: "30px 12px", textAlign: "center", color: "#718087", fontSize: "12px" }}>This customer has no reservations yet.</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", minWidth: "850px", borderCollapse: "collapse", textAlign: "left" }}>
                    <thead><tr style={{ background: "#f5f8f8" }}>
                      {["REFERENCE", "VEHICLE", "PICKUP", "RETURN", "DAYS", "TOTAL", "STATUS"].map((heading) => (
                        <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                      ))}
                    </tr></thead>
                    <tbody>{reservations.map((reservation) => (
                      <tr key={reservation.id}>
                        <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#087c8b", fontSize: "10px", fontWeight: 800 }}>{reservation.reservation_number}</td>
                        <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "10px" }}>{vehicleById.get(reservation.vehicle_id) ?? "Vehicle"}</td>
                        <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "10px" }}>{locationById.get(reservation.pickup_location_id) ?? "—"}<div style={{ marginTop: "4px", color: "#879197", fontSize: "9px" }}>{dateTimeLabel(reservation.pickup_datetime)}</div></td>
                        <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "10px" }}>{locationById.get(reservation.return_location_id) ?? "—"}<div style={{ marginTop: "4px", color: "#879197", fontSize: "9px" }}>{dateTimeLabel(reservation.return_datetime)}</div></td>
                        <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "10px" }}>{reservation.rental_days}</td>
                        <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#17323b", fontSize: "10px", fontWeight: 800, whiteSpace: "nowrap" }}>{money(reservation.total_price, reservation.currency)}</td>
                        <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "10px", fontWeight: 800 }}>{reservation.reservation_status}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}


export default function AdminCustomerDetailsPage() {
  return (
    <Suspense fallback={<main style={{ padding: "48px 7%", color: "#66737b" }}>Loading customer details…</main>}>
      <AdminCustomerDetailsContent />
    </Suspense>
  );
}
