"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Payment = {
  id: string;
  reservation_id: string;
  amount: string | number;
  currency: string;
  payment_method: string;
  payment_provider: string;
  transaction_reference: string | null;
  payment_status: string;
  paid_at: string | null;
  created_at: string;
};
type Reservation = {
  id: string;
  reservation_number: string;
  customer_id: string;
};
type Customer = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
};

const paymentStatuses = ["Pending", "Paid", "Failed", "Refunded"];
const money = (value: string | number, currency: string) =>
  `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;
const dateTime = (value: string | null) => value ? new Date(value).toLocaleString() : "—";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filter, setFilter] = useState("All Payments");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadRecords() {
      setLoading(true);
      setError("");
      try {
        const endpoints = [
          "/api/v1/admin/payments",
          "/api/v1/admin/reservations",
          "/api/v1/admin/customers",
        ];
        const responses = await Promise.all(
          endpoints.map((url) => fetch(url, { cache: "no-store", credentials: "same-origin" }))
        );
        const failed = responses.find((response) => !response.ok);
        if (failed) {
          if (failed.status === 401 || failed.status === 403) {
            throw new Error("Please sign in with an administrator account to view payment records.");
          }
          throw new Error(`Payment records could not be loaded (HTTP ${failed.status}).`);
        }
        const [paymentData, reservationData, customerData] = await Promise.all(
          responses.map((response) => response.json())
        );
        if (!cancelled) {
          setPayments(paymentData);
          setReservations(reservationData);
          setCustomers(customerData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Payment records could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadRecords();
    return () => { cancelled = true; };
  }, []);

  const reservationById = useMemo(
    () => new Map(reservations.map((item) => [item.id, item])),
    [reservations]
  );
  const customerById = useMemo(
    () => new Map(customers.map((item) => [item.id, item])),
    [customers]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      const reservation = reservationById.get(payment.reservation_id);
      const customer = reservation ? customerById.get(reservation.customer_id) : undefined;
      const matchesStatus = filter === "All Payments" || payment.payment_status === filter;
      const searchable = [
        payment.id,
        payment.reservation_id,
        payment.transaction_reference ?? "",
        reservation?.reservation_number ?? "",
        customer ? `${customer.first_name} ${customer.last_name} ${customer.email}` : "",
      ].join(" ").toLowerCase();
      return matchesStatus && (!term || searchable.includes(term));
    });
  }, [payments, filter, search, reservationById, customerById]);

  const counts = {
    total: payments.length,
    paid: payments.filter((item) => item.payment_status === "Paid").length,
    pending: payments.filter((item) => item.payment_status === "Pending").length,
    refunded: payments.filter((item) => item.payment_status === "Refunded").length,
  };

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Payments</h1>
          <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Live payment records from JRIFGH's database.</p>
        </div>

        <section aria-label="Payment overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Total Payments", counts.total],
            ["Paid", counts.paid],
            ["Pending", counts.pending],
            ["Refunded", counts.refunded],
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
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Payment Transactions</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>{loading ? "Loading payment records…" : `${filtered.length} transaction(s) displayed`}</p>
            </div>
            <input
              aria-label="Search payments"
              type="search"
              placeholder="Search payment, reservation, or customer"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{ width: "min(100%, 300px)", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px 12px", fontSize: "10px", background: "#fff" }}
            />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
            {["All Payments", ...paymentStatuses].map((status) => {
              const active = filter === status;
              return (
                <button key={status} type="button" onClick={() => setFilter(status)} aria-pressed={active}
                  style={{ border: active ? "1px solid #087c8b" : "1px solid #e3e9eb", background: active ? "#eaf5f6" : "#fff", color: active ? "#087c8b" : "#66737b", borderRadius: "3px", padding: "8px 11px", fontSize: "9px", fontWeight: 700, cursor: "pointer" }}>
                  {status}
                </button>
              );
            })}
          </div>

          {error && <p role="alert" style={{ padding: "14px", background: "#fff1f0", color: "#a52b22", borderRadius: "4px", fontSize: "11px" }}>{error}</p>}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "980px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f5f8f8" }}>
                  {["PAYMENT ID", "RESERVATION", "CUSTOMER", "DATE", "AMOUNT", "METHOD / PROVIDER", "STATUS", "DETAILS"].map((heading) => (
                    <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} style={{ padding: "42px 15px", textAlign: "center", color: "#66737b", fontSize: "11px" }}>Loading payment transactions…</td></tr>
                ) : !error && filtered.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: "42px 15px", textAlign: "center", color: "#66737b", fontSize: "11px" }}>{payments.length === 0 ? "No payment records found." : "No payments match this search or status filter."}</td></tr>
                ) : !error ? filtered.map((payment) => {
                  const reservation = reservationById.get(payment.reservation_id);
                  const customer = reservation ? customerById.get(reservation.customer_id) : undefined;
                  const customerName = customer ? `${customer.first_name} ${customer.last_name}` : "Customer details unavailable";
                  const statusColor = payment.payment_status === "Paid" ? "#18794e" : payment.payment_status === "Failed" ? "#b42318" : payment.payment_status === "Refunded" ? "#6941c6" : "#946200";
                  return (
                    <tr key={payment.id}>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "9px" }} title={payment.id}>{payment.id.slice(0, 8)}…</td>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#087c8b", fontSize: "10px", fontWeight: 700 }}>{reservation?.reservation_number ?? payment.reservation_id.slice(0, 8)}</td>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "10px" }}>{customerName}{customer?.email && <div style={{ marginTop: "3px", color: "#879197", fontSize: "9px" }}>{customer.email}</div>}</td>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "9px" }}>{dateTime(payment.paid_at ?? payment.created_at)}</td>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#17323b", fontSize: "10px", fontWeight: 800, whiteSpace: "nowrap" }}>{money(payment.amount, payment.currency)}</td>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#43535b", fontSize: "9px" }}>{payment.payment_method}<div style={{ marginTop: "3px", color: "#879197" }}>{payment.payment_provider}</div></td>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", fontSize: "9px", fontWeight: 800, color: statusColor }}>{payment.payment_status}</td>
                      <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", whiteSpace: "nowrap" }}>
                        <Link href={`/admin/payments/${payment.id}`} style={{ color: "#087c8b", fontSize: "9px", fontWeight: 800, textDecoration: "none" }}>VIEW DETAILS →</Link>
                      </td>
                    </tr>
                  );
                }) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ marginTop: "18px", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "21px" }}>
          <h2 style={{ margin: "0 0 12px", color: "#23323a", fontSize: "15px" }}>Payment statuses</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
            {[
              ["Pending", "Payment has not yet been completed or confirmed."],
              ["Paid", "The payment provider confirms the payment succeeded."],
              ["Failed", "The payment attempt was unsuccessful."],
              ["Refunded", "A refund has been processed for the payment."],
            ].map(([status, description]) => (
              <div key={status} style={{ border: "1px solid #e8edef", borderRadius: "4px", padding: "13px" }}>
                <p style={{ margin: "0 0 5px", color: "#263740", fontSize: "11px", fontWeight: 800 }}>{status}</p>
                <p style={{ margin: 0, color: "#78858b", fontSize: "10px", lineHeight: 1.6 }}>{description}</p>
              </div>
            ))}
          </div>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          Payment records are read directly from the backend. Refund processing is not enabled here yet; card numbers and security codes must never be stored in this application.
        </p>
      </div>
    </main>
  );
}
