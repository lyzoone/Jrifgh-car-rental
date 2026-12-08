"use client";

import { useEffect, useMemo, useState } from "react";

type CustomerProfile = {
  first_name: string;
  last_name: string;
  email: string;
};

type Reservation = {
  id: string;
  reservation_number: string;
  pickup_datetime: string;
  return_datetime: string;
  rental_days: number;
  total_price: string | number;
  currency: string;
  reservation_status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function formatPrice(value: string | number, currency: string) {
  return `${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))} ${currency}`;
}

function DashboardCard({
  title,
  value,
  description,
  href,
}: {
  title: string;
  value: string | number;
  description: string;
  href?: string;
}) {
  const content = (
    <>
      <span style={{ color: "#667780", fontSize: "12px", fontWeight: 700 }}>{title}</span>
      <strong style={{ display: "block", color: "#17323b", fontSize: "30px", margin: "10px 0 5px" }}>{value}</strong>
      <span style={{ color: "#718087", fontSize: "12px", lineHeight: 1.6 }}>{description}</span>
    </>
  );

  return href ? (
    <a href={href} style={{ display: "block", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "20px", textDecoration: "none", color: "inherit" }}>
      {content}
    </a>
  ) : (
    <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "20px" }}>
      {content}
    </div>
  );
}

export default function MyAccountPage() {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [profileResponse, reservationsResponse] = await Promise.all([
          fetch("/api/v1/customers/me", { credentials: "same-origin", cache: "no-store" }),
          fetch("/api/v1/reservations/me", { credentials: "same-origin", cache: "no-store" }),
        ]);

        const [profileData, reservationData] = await Promise.all([
          profileResponse.json().catch(() => ({})),
          reservationsResponse.json().catch(() => ({})),
        ]);

        if (profileResponse.status === 401 || reservationsResponse.status === 401) {
          throw new Error("Please sign in to view your customer dashboard.");
        }
        if (!profileResponse.ok) {
          throw new Error(typeof profileData.detail === "string" ? profileData.detail : "Your account information could not be loaded.");
        }
        if (!reservationsResponse.ok) {
          throw new Error(typeof reservationData.detail === "string" ? reservationData.detail : "Your reservations could not be loaded.");
        }
        if (!Array.isArray(reservationData)) {
          throw new Error("The reservations response was not in the expected format.");
        }

        if (active) {
          setProfile({
            first_name: profileData.first_name ?? "",
            last_name: profileData.last_name ?? "",
            email: profileData.email ?? "",
          });
          setReservations(reservationData as Reservation[]);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Your dashboard could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => { active = false; };
  }, []);

  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    setCurrentTime(Date.now());
  }, []);

  const upcomingReservations = useMemo(() => {
    if (currentTime === null) return [];
    return reservations.filter((item) =>
      (item.reservation_status === "Pending" || item.reservation_status === "Confirmed") &&
      new Date(item.return_datetime).getTime() >= currentTime
    );
  }, [reservations, currentTime]);

  const pendingReservations = reservations.filter((item) => item.reservation_status === "Pending");
  const recentReservations = [...reservations]
    .sort((a, b) => new Date(b.pickup_datetime).getTime() - new Date(a.pickup_datetime).getTime())
    .slice(0, 3);

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">CUSTOMER AREA</span>
          <h2>My Account</h2>
          <p>Your JRIFGH reservations and account information in one place.</p>
        </div>

        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          {loading ? (
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "28px", textAlign: "center", color: "#66737b" }}>
              Loading your account...
            </div>
          ) : error ? (
            <div role="alert" style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "28px", textAlign: "center" }}>
              <p style={{ color: "#963b32", margin: "0 0 16px", fontSize: "13px" }}>{error}</p>
              <a href="/sign-in" className="primary-btn" style={{ display: "inline-block" }}>Sign In</a>
            </div>
          ) : (
            <>
              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "24px", marginBottom: "18px" }}>
                <span className="kicker">WELCOME BACK</span>
                <h3 style={{ margin: "8px 0 5px", color: "#17323b", fontSize: "22px" }}>
                  {profile?.first_name || profile?.last_name
                    ? `Hello, ${[profile.first_name, profile.last_name].filter(Boolean).join(" ")}`
                    : "Welcome to your account"}
                </h3>
                <p style={{ margin: 0, color: "#66737b", fontSize: "13px" }}>{profile?.email}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "18px" }}>
                  <a href="/my-profile" className="primary-btn">Manage My Profile</a>
                  <a href="/my-reservations" className="secondary-btn">View My Reservations</a>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "20px" }}>
                <DashboardCard title="Total Reservations" value={reservations.length} description="All reservations linked to your account." href="/my-reservations" />
                <DashboardCard title="Upcoming Rentals" value={upcomingReservations.length} description="Pending or confirmed rentals that have not ended." href="/my-reservations" />
                <DashboardCard title="Pending Requests" value={pendingReservations.length} description="Reservations waiting for confirmation." href="/my-reservations" />
              </div>

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                  <div>
                    <h3 style={{ margin: "0 0 5px", color: "#17323b", fontSize: "17px" }}>Recent Reservations</h3>
                    <p style={{ margin: 0, color: "#718087", fontSize: "12px" }}>Your latest booking activity.</p>
                  </div>
                  <a href="/my-reservations" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>View All →</a>
                </div>

                {recentReservations.length === 0 ? (
                  <div style={{ border: "1px dashed #d5e0e3", borderRadius: "5px", padding: "26px 18px", textAlign: "center" }}>
                    <h4 style={{ margin: "0 0 7px", color: "#354b53", fontSize: "14px" }}>No reservations yet</h4>
                    <p style={{ margin: "0 0 15px", color: "#849198", fontSize: "12px" }}>When you book a JRIFGH vehicle while signed in, your reservations will appear here.</p>
                    <a href="/our-fleet" className="primary-btn" style={{ display: "inline-block" }}>Explore Our Fleet</a>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {recentReservations.map((reservation) => (
                      <a key={reservation.id} href={`/my-reservations/${reservation.id}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", border: "1px solid #edf0f1", borderRadius: "6px", padding: "15px", textDecoration: "none", color: "inherit" }}>
                        <div>
                          <strong style={{ display: "block", color: "#17323b", fontSize: "13px" }}>{reservation.reservation_number}</strong>
                          <span style={{ display: "block", marginTop: "5px", color: "#718087", fontSize: "12px" }}>{formatDate(reservation.pickup_datetime)} · {reservation.rental_days} days</span>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <strong style={{ display: "block", color: "#263b43", fontSize: "13px" }}>{formatPrice(reservation.total_price, reservation.currency)}</strong>
                          <span style={{ display: "inline-block", marginTop: "5px", color: "#17515c", background: "#edf6f7", borderRadius: "20px", padding: "4px 9px", fontSize: "11px", fontWeight: 700 }}>{reservation.reservation_status}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginTop: "18px" }}>
                <DashboardCard title="My Profile" value="Personal details" description="View and update your contact information." href="/my-profile" />
                <DashboardCard title="Payment History" value="Transactions" description="Review payments and refunds related to your rentals." href="/payment-history" />
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
