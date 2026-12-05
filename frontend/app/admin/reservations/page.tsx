"use client";

import { useEffect, useMemo, useState } from "react";

type Reservation = {
  id: string;
  reservation_number: string;
  customer_id: string;
  vehicle_id: string;
  pickup_location_id: string;
  return_location_id: string;
  pickup_datetime: string;
  return_datetime: string;
  rental_days: number;
  daily_rate: string | number;
  currency: string;
  base_amount: string | number;
  discount_amount: string | number;
  additional_charges: string | number;
  tax_amount: string | number;
  total_price: string | number;
  reservation_status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
  special_requests: string | null;
  created_at: string;
};
type Customer = { id: string; first_name: string; last_name: string; email: string; phone: string };
type Vehicle = { id: string; name: string };
type Location = { id: string; name: string; city: string; country: string };

const filters = ["All Reservations", "Pending", "Confirmed", "Cancelled", "Completed"];

const money = (value: string | number, currency: string) =>
  `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;
const dateTime = (value: string) => new Date(value).toLocaleString();

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [filter, setFilter] = useState("All Reservations");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadRecords() {
      setLoading(true);
      setError("");
      try {
        const endpoints = ["/api/v1/admin/reservations", "/api/v1/admin/customers", "/api/v1/admin/vehicles", "/api/v1/admin/locations"];
        const responses = await Promise.all(endpoints.map((url) => fetch(url, { cache: "no-store", credentials: "same-origin" })));
        const failed = responses.find((response) => !response.ok);
        if (failed) {
          if (failed.status === 401 || failed.status === 403) throw new Error("Please sign in with an administrator account to view reservation records.");
          throw new Error(`Reservation records could not be loaded (HTTP ${failed.status}).`);
        }
        const [reservationData, customerData, vehicleData, locationData] = await Promise.all(responses.map((response) => response.json()));
        if (!cancelled) {
          setReservations(reservationData);
          setCustomers(customerData);
          setVehicles(vehicleData);
          setLocations(locationData);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Reservation records could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadRecords();
    return () => { cancelled = true; };
  }, []);

  const customerById = useMemo(() => new Map(customers.map((item) => [item.id, item])), [customers]);
  const vehicleById = useMemo(() => new Map(vehicles.map((item) => [item.id, item])), [vehicles]);
  const locationById = useMemo(() => new Map(locations.map((item) => [item.id, item])), [locations]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reservations.filter((reservation) => {
      const customer = customerById.get(reservation.customer_id);
      const matchesStatus = filter === "All Reservations" || reservation.reservation_status === filter;
      const searchable = [
        reservation.reservation_number,
        customer ? `${customer.first_name} ${customer.last_name} ${customer.email}` : "",
        vehicleById.get(reservation.vehicle_id)?.name ?? "",
      ].join(" ").toLowerCase();
      return matchesStatus && (!term || searchable.includes(term));
    });
  }, [reservations, filter, search, customerById, vehicleById]);

  const counts = {
    total: reservations.length,
    pending: reservations.filter((item) => item.reservation_status === "Pending").length,
    confirmed: reservations.filter((item) => item.reservation_status === "Confirmed").length,
    completed: reservations.filter((item) => item.reservation_status === "Completed").length,
  };

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Reservations</h1>
          <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Live reservation records from JRIFGH's database.</p>
        </div>

        <section aria-label="Reservation summary" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Total Reservations", counts.total],
            ["Pending Review", counts.pending],
            ["Confirmed", counts.confirmed],
            ["Completed", counts.completed],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{String(label).toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        {error && <p role="alert" style={{ padding: "14px 16px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "17px" }}>
            <div>
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Reservation Records</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>Search by reference, customer, email, or vehicle.</p>
            </div>
            <input aria-label="Search reservations" type="search" placeholder="Search reservations" value={search} onChange={(event) => setSearch(event.target.value)} style={{ width: "min(100%, 270px)", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px 12px", fontSize: "12px" }} />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
            {filters.map((item) => (
              <button key={item} type="button" onClick={() => setFilter(item)} style={{ border: filter === item ? "1px solid #087c8b" : "1px solid #e3e9eb", background: filter === item ? "#eaf5f6" : "#fff", color: filter === item ? "#087c8b" : "#66737b", borderRadius: "3px", padding: "8px 11px", fontSize: "10px", fontWeight: 700, cursor: "pointer" }}>{item}</button>
            ))}
          </div>

          {loading ? <p style={{ padding: "35px", textAlign: "center", color: "#718087", fontSize: "12px" }}>Loading reservation records...</p> : error ? null : filtered.length === 0 ? (
            <p style={{ padding: "35px", textAlign: "center", color: "#718087", fontSize: "12px" }}>No reservations match this search or status filter.</p>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {filtered.map((reservation) => {
                const customer = customerById.get(reservation.customer_id);
                const vehicle = vehicleById.get(reservation.vehicle_id);
                const pickup = locationById.get(reservation.pickup_location_id);
                const dropoff = locationById.get(reservation.return_location_id);
                return (
                  <article key={reservation.id} style={{ border: "1px solid #e3e9eb", borderRadius: "5px", padding: "17px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", alignItems: "center", marginBottom: "13px" }}>
                      <a href={`/admin/reservations/${reservation.id}`} style={{ color: "#174c58", fontSize: "14px", fontWeight: 800, textDecoration: "none" }}>{reservation.reservation_number} · VIEW DETAILS →</a>
                      <span style={{ background: reservation.reservation_status === "Pending" ? "#fff5df" : "#eaf5f6", color: reservation.reservation_status === "Pending" ? "#8a5b22" : "#087c8b", padding: "6px 9px", borderRadius: "3px", fontSize: "10px", fontWeight: 800 }}>{reservation.reservation_status}</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px", color: "#526970", fontSize: "12px", lineHeight: 1.7 }}>
                      <div><strong style={{ color: "#263740" }}>Customer</strong><br />{customer ? `${customer.first_name} ${customer.last_name}` : "Customer record unavailable"}<br />{customer?.email ?? ""}<br />{customer?.phone ?? ""}</div>
                      <div><strong style={{ color: "#263740" }}>Vehicle</strong><br />{vehicle?.name ?? "Vehicle record unavailable"}<br />{reservation.rental_days} rental day(s)</div>
                      <div><strong style={{ color: "#263740" }}>Pick-up</strong><br />{pickup ? `${pickup.name} — ${pickup.city}, ${pickup.country}` : "Location unavailable"}<br />{dateTime(reservation.pickup_datetime)}</div>
                      <div><strong style={{ color: "#263740" }}>Return</strong><br />{dropoff ? `${dropoff.name} — ${dropoff.city}, ${dropoff.country}` : "Location unavailable"}<br />{dateTime(reservation.return_datetime)}</div>
                    </div>
                    <div style={{ borderTop: "1px solid #edf1f2", marginTop: "14px", paddingTop: "12px", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ color: "#718087", fontSize: "11px" }}>Created {dateTime(reservation.created_at)}</span>
                      <strong style={{ color: "#123c49", fontSize: "15px" }}>{money(reservation.total_price, reservation.currency)}</strong>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        <p style={{ margin: "20px 0 0", color: "#718087", fontSize: "10px", lineHeight: 1.7 }}>Reservation and customer details are loaded from protected administrator endpoints. Pending requests have not been paid or confirmed.</p>
      </div>
    </main>
  );
}
