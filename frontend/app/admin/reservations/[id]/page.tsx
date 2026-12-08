"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Reservation = {
  id: string; reservation_number: string; customer_id: string; vehicle_id: string;
  pickup_location_id: string; return_location_id: string; pickup_datetime: string;
  return_datetime: string; rental_days: number; daily_rate: string | number;
  currency: string; base_amount: string | number; discount_amount: string | number;
  additional_charges: string | number; tax_amount: string | number; total_price: string | number;
  reservation_status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
  special_requests: string | null; created_at: string; updated_at: string;
};
type Customer = { first_name: string; last_name: string; email: string; phone: string; address: string | null; city: string | null; country: string | null };
type Vehicle = { name: string; brand: string; model: string; category: string; year: number | null; transmission: string; fuel_type: string; seats: number; daily_rate: string | number };
type Location = { name: string; address: string; city: string; country: string; meeting_instructions: string | null };
type History = { old_status: string | null; new_status: string; changed_by_email: string | null; changed_by_role: string | null; change_reason: string | null; created_at: string };
type Payment = { id: string; reservation_id: string; amount: string | number; currency: string; payment_status: string; payment_provider: string; paid_at: string | null; created_at: string };

const money = (value: string | number, currency: string) =>
  `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;
const dateTime = (value: string) => new Date(value).toLocaleString();

function AdminReservationDetailsContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [pickup, setPickup] = useState<Location | null>(null);
  const [dropoff, setDropoff] = useState<Location | null>(null);
  const [history, setHistory] = useState<History[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadDetails() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/admin/reservations/${encodeURIComponent(id)}`, { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new Error("Please sign in with an administrator account to view this reservation.");
        if (response.status === 404) throw new Error("Reservation not found.");
        throw new Error(`Could not load reservation (HTTP ${response.status}).`);
      }
      const record: Reservation = await response.json();
      const [customerResponse, vehicleResponse, pickupResponse, returnResponse, historyResponse, paymentsResponse] = await Promise.all([
        fetch(`/api/v1/admin/customers/${record.customer_id}`, { cache: "no-store", credentials: "same-origin" }),
        fetch(`/api/v1/admin/vehicles/${record.vehicle_id}`, { cache: "no-store", credentials: "same-origin" }),
        fetch(`/api/v1/admin/locations/${record.pickup_location_id}`, { cache: "no-store", credentials: "same-origin" }),
        fetch(`/api/v1/admin/locations/${record.return_location_id}`, { cache: "no-store", credentials: "same-origin" }),
        fetch(`/api/v1/admin/reservations/${encodeURIComponent(id)}/status-history`, { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/v1/admin/payments", { cache: "no-store", credentials: "same-origin" }),
      ]);
      const related = await Promise.all([customerResponse, vehicleResponse, pickupResponse, returnResponse].map(async (res) => res.ok ? res.json() : null));
      const historyData = historyResponse.ok ? await historyResponse.json() : [];
      const paymentData: Payment[] = paymentsResponse.ok ? await paymentsResponse.json() : [];
      setReservation(record);
      setCustomer(related[0]);
      setVehicle(related[1]);
      setPickup(related[2]);
      setDropoff(related[3]);
      setHistory(historyData);
      setPayments(paymentData.filter((payment) => payment.id && paymentData && payment.reservation_id === record.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reservation details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (id) void loadDetails(); }, [id]);

  async function changeStatus(nextStatus: "Confirmed" | "Cancelled" | "Completed") {
    if (!reservation) return;
    const reason = nextStatus === "Cancelled" ? window.prompt("Optional reason for cancellation:") : null;
    if (nextStatus === "Cancelled" && reason === null) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/v1/admin/reservations/${encodeURIComponent(id)}/status`, {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservation_status: nextStatus, change_reason: reason || null }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.detail === "string" ? result.detail : `Status update failed (HTTP ${response.status}).`);
      setNotice(`Reservation status changed to ${nextStatus}.`);
      await loadDetails();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update reservation status.");
    } finally {
      setSaving(false);
    }
  }

  const paidTotal = payments.filter((payment) => payment.payment_status === "Paid" && payment.currency === reservation?.currency).reduce((total, payment) => total + Number(payment.amount), 0);
  const labelStyle = { margin: "0 0 6px", color: "#879197", fontSize: "9px", fontWeight: 800 as const, letterSpacing: ".5px" };
  const valueStyle = { margin: 0, color: "#43535b", fontSize: "12px", lineHeight: 1.7 };

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
        <a href="/admin/reservations" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO RESERVATIONS</a>
        {loading ? <p style={{ padding: "40px 0", color: "#718087" }}>Loading reservation details...</p> : error && !reservation ? <p role="alert" style={{ padding: "15px", background: "#fff1f0", color: "#963b32" }}>{error}</p> : reservation && <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "18px", margin: "22px 0 28px" }}>
            <div><span className="kicker">ADMINISTRATION · RESERVATION DETAILS</span><h1 style={{ margin: "7px 0 8px", color: "#1d2730", fontSize: "clamp(29px, 4vw, 38px)", letterSpacing: "-1px" }}>{reservation.reservation_number}</h1><p style={{ margin: 0, color: "#66737b", fontSize: "11px" }}>Created {dateTime(reservation.created_at)}</p></div>
            <span style={{ background: reservation.reservation_status === "Pending" ? "#fff4dd" : "#eaf5f6", color: reservation.reservation_status === "Pending" ? "#8a6827" : "#087c8b", padding: "10px 14px", borderRadius: "3px", fontSize: "10px", fontWeight: 800 }}>STATUS · {reservation.reservation_status.toUpperCase()}</span>
          </div>

          {notice && <p role="status" style={{ padding: "13px 15px", background: "#edf8f1", border: "1px solid #cce8d5", color: "#23633b", borderRadius: "4px", fontSize: "12px" }}>{notice}</p>}
          {error && <p role="alert" style={{ padding: "13px 15px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.7fr) minmax(230px, .8fr)", gap: "18px", alignItems: "start" }}>
            <div style={{ display: "grid", gap: "16px" }}>
              <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                <h2 style={{ margin: "0 0 17px", color: "#23323a", fontSize: "16px" }}>Customer Information</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "17px" }}>
                  <div><p style={labelStyle}>FULL NAME</p><p style={valueStyle}>{customer ? `${customer.first_name} ${customer.last_name}` : "Customer information unavailable"}</p></div>
                  <div><p style={labelStyle}>EMAIL</p><p style={valueStyle}>{customer?.email ?? "—"}</p></div>
                  <div><p style={labelStyle}>PHONE</p><p style={valueStyle}>{customer?.phone ?? "—"}</p></div>
                  <div><p style={labelStyle}>ADDRESS</p><p style={valueStyle}>{[customer?.address, customer?.city, customer?.country].filter(Boolean).join(", ") || "Not provided"}</p></div>
                </div>
              </section>

              <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                <h2 style={{ margin: "0 0 17px", color: "#23323a", fontSize: "16px" }}>Vehicle and Rental Details</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "17px" }}>
                  <div><p style={labelStyle}>VEHICLE</p><p style={valueStyle}>{vehicle ? `${vehicle.name} · ${vehicle.brand} ${vehicle.model}` : "Vehicle information unavailable"}</p></div>
                  <div><p style={labelStyle}>CATEGORY / YEAR</p><p style={valueStyle}>{vehicle ? `${vehicle.category} · ${vehicle.year ?? "Year not listed"}` : "—"}</p></div>
                  <div><p style={labelStyle}>TRANSMISSION / FUEL</p><p style={valueStyle}>{vehicle ? `${vehicle.transmission} · ${vehicle.fuel_type}` : "—"}</p></div>
                  <div><p style={labelStyle}>RENTAL DURATION</p><p style={valueStyle}>{reservation.rental_days} day(s)</p></div>
                  <div><p style={labelStyle}>PICK-UP LOCATION</p><p style={valueStyle}>{pickup ? `${pickup.name}, ${pickup.city}, ${pickup.country}` : "Location unavailable"}<br />{pickup?.address ?? ""}<br />{pickup?.meeting_instructions ?? ""}</p></div>
                  <div><p style={labelStyle}>PICK-UP DATE / TIME</p><p style={valueStyle}>{dateTime(reservation.pickup_datetime)}</p></div>
                  <div><p style={labelStyle}>RETURN LOCATION</p><p style={valueStyle}>{dropoff ? `${dropoff.name}, ${dropoff.city}, ${dropoff.country}` : "Location unavailable"}<br />{dropoff?.address ?? ""}<br />{dropoff?.meeting_instructions ?? ""}</p></div>
                  <div><p style={labelStyle}>RETURN DATE / TIME</p><p style={valueStyle}>{dateTime(reservation.return_datetime)}</p></div>
                  <div><p style={labelStyle}>SPECIAL REQUESTS</p><p style={valueStyle}>{reservation.special_requests || "None"}</p></div>
                </div>
              </section>

              <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                <h2 style={{ margin: "0 0 17px", color: "#23323a", fontSize: "16px" }}>Price Breakdown</h2>
                {[
                  ["Daily rate", money(reservation.daily_rate, reservation.currency)],
                  ["Base rental", money(reservation.base_amount, reservation.currency)],
                  ["Discounts", `−${money(reservation.discount_amount, reservation.currency)}`],
                  ["Additional charges", money(reservation.additional_charges, reservation.currency)],
                  ["Taxes", money(reservation.tax_amount, reservation.currency)],
                ].map(([label, value]) => <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: "15px", padding: "9px 0", borderBottom: "1px solid #edf1f2", color: "#526970", fontSize: "12px" }}><span>{label}</span><span>{value}</span></div>)}
                <div style={{ display: "flex", justifyContent: "space-between", gap: "15px", paddingTop: "15px", color: "#123c49", fontSize: "16px", fontWeight: 800 }}><span>Recorded total</span><span>{money(reservation.total_price, reservation.currency)}</span></div>
              </section>

              <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
                <h2 style={{ margin: "0 0 15px", color: "#23323a", fontSize: "16px" }}>Status History</h2>
                {history.length === 0 ? <p style={valueStyle}>No status changes have been recorded yet.</p> : history.map((item, index) => <div key={`${item.created_at}-${index}`} style={{ padding: "10px 0", borderBottom: "1px solid #edf1f2", fontSize: "11px", color: "#526970" }}><strong style={{ color: "#263740" }}>{item.old_status ?? "Created"} → {item.new_status}</strong><br />{dateTime(item.created_at)}<br />Changed by: {item.changed_by_email
                  ? (item.changed_by_role ?? "User") + " · " + item.changed_by_email
                  : (item.change_reason ?? "").toLowerCase().includes("guest reservation submitted")
                    ? "Guest customer (no account)"
                    : (item.change_reason ?? "").toLowerCase().includes("guest sandbox payment")
                      ? "Payment system · Sandbox"
                      : (item.change_reason ?? "").toLowerCase().includes("payment confirmed by")
                        ? "Payment provider"
                        : "System"}{item.change_reason ? <><br />Reason: {item.change_reason}</> : null}</div>)}
              </section>
            </div>

            <aside style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <h2 style={{ margin: "0 0 9px", color: "#23323a", fontSize: "16px" }}>Reservation Actions</h2>
              <p style={{ margin: "0 0 16px", color: "#718087", fontSize: "11px", lineHeight: 1.7 }}>Manage the booking status. A reservation must not be confirmed until payment has been verified.</p>
              {reservation.reservation_status === "Pending" && <>
                <button type="button" disabled={saving || paidTotal < Number(reservation.total_price)} onClick={() => void changeStatus("Confirmed")} style={{ width: "100%", padding: "12px 10px", marginBottom: "9px", border: "1px solid #cfe3d5", borderRadius: "3px", background: paidTotal >= Number(reservation.total_price) ? "#edf8f1" : "#f5f8f8", color: paidTotal >= Number(reservation.total_price) ? "#23633b" : "#9aa4a8", fontSize: "10px", fontWeight: 800, cursor: saving || paidTotal < Number(reservation.total_price) ? "not-allowed" : "pointer" }}>{saving ? "SAVING..." : paidTotal >= Number(reservation.total_price) ? "CONFIRM RESERVATION" : "PAYMENT REQUIRED BEFORE CONFIRMATION"}</button>
                <button type="button" disabled={saving} onClick={() => void changeStatus("Cancelled")} style={{ width: "100%", padding: "12px 10px", border: "1px solid #ead5d2", borderRadius: "3px", background: "#fff7f6", color: "#963b32", fontSize: "10px", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "SAVING..." : "CANCEL RESERVATION"}</button>
              </>}
              {reservation.reservation_status === "Confirmed" && <button type="button" disabled={saving} onClick={() => void changeStatus("Completed")} style={{ width: "100%", padding: "12px 10px", border: "1px solid #d5e5e8", borderRadius: "3px", background: "#eaf5f6", color: "#087c8b", fontSize: "10px", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>MARK AS COMPLETED</button>}
              {["Cancelled", "Completed"].includes(reservation.reservation_status) && <p style={{ color: "#718087", fontSize: "11px" }}>This reservation is in a final status and cannot be changed.</p>}
              <div style={{ marginTop: "18px", padding: "13px", background: "#f5f8f8", borderRadius: "4px" }}>
                <p style={{ margin: "0 0 8px", color: "#879197", fontSize: "9px", fontWeight: 800 }}>PAYMENT RECORDS</p>
                {payments.length === 0 ? <p style={{ margin: 0, color: "#43535b", fontSize: "11px", lineHeight: 1.6 }}>No payment records found.</p> : payments.map((payment) => <div key={payment.id} style={{ padding: "7px 0", borderBottom: "1px solid #e3e9eb", color: "#43535b", fontSize: "11px", lineHeight: 1.6 }}><strong>{payment.payment_status}</strong><br />{money(payment.amount, payment.currency)} · {payment.payment_provider}</div>)}
                <p style={{ margin: "9px 0 0", color: paidTotal >= Number(reservation.total_price) ? "#23633b" : "#8a6827", fontSize: "10px", lineHeight: 1.6 }}>{paidTotal >= Number(reservation.total_price) ? "Full payment verified. Reservation may be confirmed." : `Verified paid: ${money(paidTotal, reservation.currency)} of ${money(reservation.total_price, reservation.currency)}. Full payment is required before confirmation.`}</p>
              </div>
              <a href="/admin/reservations" style={{ display: "block", marginTop: "18px", textAlign: "center", color: "#087c8b", fontSize: "10px", fontWeight: 800 }}>Return to reservations</a>
            </aside>
          </div>
        </>}
      </div>
    </main>
  );
}


export default function AdminReservationDetailsPage() {
  return (
    <Suspense fallback={<main style={{ padding: "48px 7%", minHeight: "75vh" }}>Loading reservation details...</main>}>
      <AdminReservationDetailsContent />
    </Suspense>
  );
}
