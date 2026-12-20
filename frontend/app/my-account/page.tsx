"use client";

import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../components/LanguageProvider";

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
  const { t } = useLanguage();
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
          <span className="kicker">{t("account.kicker")}</span>
          <h2>{t("account.title")}</h2>
          <p>{t("account.intro")}</p>
        </div>

        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          {loading ? (
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "28px", textAlign: "center", color: "#66737b" }}>
              {t("account.loading")}
            </div>
          ) : error ? (
            <div role="alert" style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "28px", textAlign: "center" }}>
              <p style={{ color: "#963b32", margin: "0 0 16px", fontSize: "13px" }}>{error}</p>
              <a href="/sign-in" className="primary-btn" style={{ display: "inline-block" }}>{t("account.signIn")}</a>
            </div>
          ) : (
            <>
              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "24px", marginBottom: "18px" }}>
                <span className="kicker">{t("account.welcome")}</span>
                <h3 style={{ margin: "8px 0 5px", color: "#17323b", fontSize: "22px" }}>
                  {profile?.first_name || profile?.last_name
                    ? `Hello, ${[profile.first_name, profile.last_name].filter(Boolean).join(" ")}`
                     : t("account.welcomeText")}
                </h3>
                <p style={{ margin: 0, color: "#66737b", fontSize: "13px" }}>{profile?.email}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "18px" }}>
                  <a href="/my-profile" className="primary-btn">{t("account.manageProfile")}</a>
                  <a href="/my-reservations" className="secondary-btn">{t("account.viewReservations")}</a>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "20px" }}>
                <DashboardCard title={t("account.total")} value={reservations.length} description={t("account.totalDesc")} href="/my-reservations" />
                <DashboardCard title={t("account.upcoming")} value={upcomingReservations.length} description={t("account.upcomingDesc")} href="/my-reservations" />
                <DashboardCard title={t("account.pending")} value={pendingReservations.length} description={t("account.pendingDesc")} href="/my-reservations" />
              </div>

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                  <div>
                    <h3 style={{ margin: "0 0 5px", color: "#17323b", fontSize: "17px" }}>{t("account.recent")}</h3>
                    <p style={{ margin: 0, color: "#718087", fontSize: "12px" }}>{t("account.latest")}</p>
                  </div>
                  <a href="/my-reservations" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>{t("account.viewAll")} →</a>
                </div>

                {recentReservations.length === 0 ? (
                  <div style={{ border: "1px dashed #d5e0e3", borderRadius: "5px", padding: "26px 18px", textAlign: "center" }}>
                    <h4 style={{ margin: "0 0 7px", color: "#354b53", fontSize: "14px" }}>{t("account.none")}</h4>
                    <p style={{ margin: "0 0 15px", color: "#849198", fontSize: "12px" }}>{t("account.noneDesc")}</p>
                    <a href="/our-fleet" className="primary-btn" style={{ display: "inline-block" }}>{t("account.explore")}</a>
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
                <DashboardCard title={t("account.profile")} value={t("account.personal")} description={t("account.update")} href="/my-profile" />
                <DashboardCard title={t("account.payments")} value={t("account.transactions")} description={t("account.paymentsDesc")} href="/payment-history" />
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
