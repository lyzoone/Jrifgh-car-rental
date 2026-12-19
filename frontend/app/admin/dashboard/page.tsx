"use client";

import { useEffect, useState } from "react";

type Revenue = { currency: string; amount: string | number };
type RecentReservation = {
  id: string;
  reservation_number: string;
  customer_name: string;
  vehicle_name: string;
  reservation_status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
  total_price: string | number;
  currency: string;
  created_at: string;
};
type DashboardSummary = {
  total_vehicles: number;
  total_customers: number;
  registered_accounts: number;
  guest_profiles: number;
  total_reservations: number;
  total_payments: number;
  pending_reservations: number;
  reservation_status_counts: Record<string, number>;
  vehicle_status_counts: Record<string, number>;
  revenue_by_currency: Revenue[];
  recent_reservations: RecentReservation[];
};

const sections = [
  { number: "01", title: "Reservations", description: "Review booking requests, confirm rentals, and manage reservation status.", href: "/admin/reservations" },
  { number: "02", title: "Vehicles", description: "Add vehicles, update details, and manage availability.", href: "/admin/vehicles" },
  { number: "03", title: "Customers", description: "Review registered accounts, guest profiles, and rental history.", href: "/admin/customers" },
  { number: "04", title: "Payments", description: "Track payment records, pending amounts, and refunds.", href: "/admin/payments" },
  { number: "05", title: "Pricing", description: "Manage daily rates and rental pricing rules.", href: "/admin/pricing" },
  { number: "06", title: "Locations", description: "Manage office, airport, and vehicle handover locations.", href: "/admin/locations" },
  { number: "07", title: "Homepage Hero Image", description: "Upload and change the main homepage hero image.", href: "/admin/hero-images" },
  { number: "08", title: "Homepage Hero Text", description: "Edit the homepage tagline, headline, and description.", href: "/admin/homepage-hero-text" },
];

const numberLabel = (value: number) => new Intl.NumberFormat().format(value);
const money = (value: string | number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 2 }).format(Number(value));
const dateLabel = (value: string) => new Date(value).toLocaleString(undefined, {
  year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/v1/admin/dashboard/summary", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            throw new Error("Please sign in with an administrator account to view the dashboard.");
          }
          throw new Error(`Dashboard data could not be loaded (HTTP ${response.status}).`);
        }
        const data: DashboardSummary = await response.json();
        if (!cancelled) setSummary(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Dashboard data could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadDashboard();
    return () => { cancelled = true; };
  }, []);

  const metrics = [
    { label: "Total Reservations", value: summary ? numberLabel(summary.total_reservations) : "—", note: "All booking records" },
    { label: "Pending Requests", value: summary ? numberLabel(summary.pending_reservations) : "—", note: "Awaiting payment or review" },
    { label: "Fleet Vehicles", value: summary ? numberLabel(summary.total_vehicles) : "—", note: "Vehicles in your fleet" },
    { label: "Registered Accounts", value: summary ? numberLabel(summary.registered_accounts) : "—", note: "Customers with login accounts" },
    { label: "Guest Profiles", value: summary ? numberLabel(summary.guest_profiles) : "—", note: "Profiles created by guest bookings" },
    { label: "Payment Records", value: summary ? numberLabel(summary.total_payments) : "—", note: "All recorded payment attempts" },
  ];

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "20px", flexWrap: "wrap", marginBottom: "30px" }}>
          <div>
            <span className="kicker">JRIFGH MANAGEMENT</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Admin Dashboard</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Live overview of your car rental operations.</p>
          </div>
          <div style={{ background: "#e8f3f4", color: "#087c8b", padding: "10px 14px", borderRadius: "3px", fontSize: "9px", fontWeight: 800, letterSpacing: "1px" }}>LIVE DATABASE DATA</div>
        </div>

        {error && <p role="alert" style={{ padding: "14px 16px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

        <section aria-label="Business overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "14px", marginBottom: "22px" }}>
          {metrics.map((metric) => (
            <div key={metric.label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 13px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".6px" }}>{metric.label.toUpperCase()}</p>
              <p style={{ margin: "0 0 7px", color: "#17323b", fontSize: "29px", fontWeight: 800 }}>{loading ? "…" : metric.value}</p>
              <p style={{ margin: 0, color: "#879197", fontSize: "9px", lineHeight: 1.5 }}>{metric.note}</p>
            </div>
          ))}
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px", marginBottom: "30px" }}>
          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
            <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "16px" }}>Net Collected Revenue</h2>
            <p style={{ margin: "0 0 17px", color: "#879197", fontSize: "10px" }}>Successful and partial payments, less successful refunds. Separate totals by currency.</p>
            {loading ? <p style={{ color: "#718087", fontSize: "12px" }}>Loading revenue…</p> : error ? <p style={{ color: "#963b32", fontSize: "11px" }}>Revenue is unavailable.</p> : summary?.revenue_by_currency.length ? (
              <div style={{ display: "grid", gap: "10px" }}>
                {summary.revenue_by_currency.map((item) => (
                  <div key={item.currency} style={{ display: "flex", justifyContent: "space-between", gap: "12px", borderTop: "1px solid #edf1f2", paddingTop: "10px" }}>
                    <span style={{ color: "#66737b", fontSize: "11px", fontWeight: 700 }}>{item.currency}</span>
                    <strong style={{ color: "#17323b", fontSize: "15px" }}>{money(item.amount, item.currency)}</strong>
                  </div>
                ))}
              </div>
            ) : <p style={{ color: "#718087", fontSize: "11px" }}>No collected payments recorded yet.</p>}
          </div>
          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
            <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "16px" }}>Fleet Status</h2>
            <p style={{ margin: "0 0 17px", color: "#879197", fontSize: "10px" }}>Current availability status recorded for each vehicle.</p>
            {loading ? <p style={{ color: "#718087", fontSize: "12px" }}>Loading fleet…</p> : error ? <p style={{ color: "#963b32", fontSize: "11px" }}>Fleet status is unavailable.</p> : (
              <div style={{ display: "grid", gap: "10px" }}>
                {["Available", "Rented", "Maintenance"].map((status) => (
                  <div key={status} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #edf1f2", paddingTop: "10px" }}>
                    <span style={{ color: "#66737b", fontSize: "11px" }}>{status}</span>
                    <strong style={{ color: "#17323b", fontSize: "13px" }}>{numberLabel(summary?.vehicle_status_counts[status] ?? 0)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "25px", marginBottom: "30px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "17px" }}>
            <div>
              <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "17px" }}>Recent Reservations</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>The five most recently created bookings.</p>
            </div>
            <a href="/admin/reservations" style={{ color: "#087c8b", fontSize: "9px", fontWeight: 800, letterSpacing: ".5px" }}>VIEW ALL RESERVATIONS →</a>
          </div>
          {loading ? <p style={{ padding: "28px 10px", textAlign: "center", color: "#718087", fontSize: "12px" }}>Loading recent reservations…</p> : error ? null : !summary?.recent_reservations.length ? (
            <div style={{ border: "1px dashed #d7e1e3", borderRadius: "4px", padding: "28px 18px", textAlign: "center" }}>
              <p style={{ margin: "0 0 6px", color: "#43535b", fontSize: "12px", fontWeight: 700 }}>No reservations to display</p>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>New bookings will appear here.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "0" }}>
              {summary.recent_reservations.map((reservation) => (
                <a key={reservation.id} href={`/admin/reservations/${reservation.id}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", flexWrap: "wrap", padding: "15px 2px", borderTop: "1px solid #edf1f2", textDecoration: "none" }}>
                  <div style={{ minWidth: "190px", flex: "1 1 220px" }}>
                    <strong style={{ display: "block", color: "#174c58", fontSize: "12px" }}>{reservation.reservation_number}</strong>
                    <span style={{ display: "block", marginTop: "5px", color: "#43535b", fontSize: "11px" }}>{reservation.customer_name} · {reservation.vehicle_name}</span>
                    <span style={{ display: "block", marginTop: "4px", color: "#879197", fontSize: "9px" }}>{dateLabel(reservation.created_at)}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span style={{ background: reservation.reservation_status === "Pending" ? "#fff5df" : reservation.reservation_status === "Cancelled" ? "#fff1f0" : "#eaf5f6", color: reservation.reservation_status === "Pending" ? "#8a5b22" : reservation.reservation_status === "Cancelled" ? "#963b32" : "#087c8b", padding: "6px 9px", borderRadius: "3px", fontSize: "9px", fontWeight: 800 }}>{reservation.reservation_status}</span>
                    <strong style={{ color: "#17323b", fontSize: "12px", whiteSpace: "nowrap" }}>{money(reservation.total_price, reservation.currency)}</strong>
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>

        <section>
          <div style={{ marginBottom: "17px" }}>
            <span className="kicker">MANAGEMENT TOOLS</span>
            <h2 style={{ margin: "-7px 0 6px", color: "#23323a", fontSize: "21px" }}>Manage Your Business</h2>
            <p style={{ margin: 0, color: "#66737b", fontSize: "11px", lineHeight: 1.7 }}>Open an area to manage its records.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "13px" }}>
            {sections.map((section) => (
              <a key={section.number} href={section.href} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px", display: "flex", gap: "15px", alignItems: "flex-start", textDecoration: "none" }}>
                <span style={{ color: "#087c8b", background: "#e8f3f4", borderRadius: "3px", padding: "9px 10px", fontSize: "10px", fontWeight: 800 }}>{section.number}</span>
                <div>
                  <h3 style={{ margin: "1px 0 7px", color: "#263740", fontSize: "13px" }}>{section.title}</h3>
                  <p style={{ margin: 0, color: "#66737b", fontSize: "10px", lineHeight: 1.7 }}>{section.description}</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        <p style={{ margin: "25px 0 0", color: "#718087", fontSize: "10px", lineHeight: 1.7 }}>Revenue is shown by currency and is calculated from recorded successful or partial payments, minus successful refunds. Pending sandbox payments are not counted as collected revenue.</p>
      </div>
    </main>
  );
}
