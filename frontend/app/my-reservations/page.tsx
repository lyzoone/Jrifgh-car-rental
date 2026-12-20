"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "../components/LanguageProvider";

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
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatPrice(value: string | number, currency: string) {
  return `${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))} ${currency}`;
}

export default function MyReservationsPage() {
  const { t } = useLanguage();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadReservations() {
      try {
        const response = await fetch("/api/v1/reservations/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (response.status === 401) {
          throw new Error("Please sign in to view your reservations.");
        }
        const result = await response.json();
        if (!response.ok) {
          throw new Error(typeof result.detail === "string" ? result.detail : "Your reservations could not be loaded.");
        }
        if (!cancelled) setReservations(result as Reservation[]);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Your reservations could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadReservations();
    return () => { cancelled = true; };
  }, []);

  async function cancelReservation(reservation: Reservation) {
    const confirmed = window.confirm(
      `Cancel reservation ${reservation.reservation_number}? This action cannot be undone.`
    );
    if (!confirmed) return;

    setCancelError("");
    setCancellingId(reservation.id);
    try {
      const response = await fetch(
        `/api/v1/reservations/${reservation.id}/cancel`,
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
        }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result.detail === "string"
            ? result.detail
            : "The reservation could not be cancelled."
        );
      }
      setReservations((current) =>
        current.map((item) =>
          item.id === reservation.id
            ? { ...item, reservation_status: "Cancelled" }
            : item
        )
      );
    } catch (err) {
      setCancelError(
        err instanceof Error
          ? err.message
          : "The reservation could not be cancelled."
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">{t("account.kicker")}</span>
          <h2>{t("reservations.title")}</h2>
          <p>{t("reservations.intro")}</p>
        </div>

        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          {cancelError && (
            <div role="alert" style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "14px 18px", marginBottom: "14px", color: "#963b32", fontSize: "13px" }}>
              {cancelError}
            </div>
          )}

          {loading ? (
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px", textAlign: "center", color: "#66737b" }}>
              {t("reservations.loading")}
            </div>
          ) : error ? (
            <div role="alert" style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px", textAlign: "center" }}>
              <p style={{ color: "#963b32", margin: "0 0 14px" }}>{error}</p>
              <a href="/sign-in" className="primary-btn" style={{ display: "inline-block" }}>{t("account.signIn")}</a>
            </div>
          ) : reservations.length === 0 ? (
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px", textAlign: "center" }}>
              <h3 style={{ margin: "0 0 9px", color: "#17323b", fontSize: "18px" }}>{t("reservations.none")}</h3>
              <p style={{ maxWidth: "560px", margin: "0 auto", color: "#66737b", fontSize: "13px", lineHeight: 1.7 }}>
                {t("reservations.noneDesc")}
              </p>
              <a href="/booking" className="primary-btn" style={{ display: "inline-block", marginTop: "18px" }}>{t("reservations.make")}</a>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {reservations.map((reservation) => (
                <article key={reservation.id} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, color: "#17323b", fontSize: "17px" }}>{reservation.reservation_number}</h3>
                    <span style={{ background: "#edf6f7", color: "#17515c", borderRadius: "20px", padding: "6px 12px", fontSize: "12px", fontWeight: 700 }}>{reservation.reservation_status}</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginTop: "18px" }}>
                    <div><span style={{ display: "block", color: "#718087", fontSize: "12px" }}>{t("reservations.pickup")}</span><strong style={{ color: "#263b43", fontSize: "13px" }}>{formatDate(reservation.pickup_datetime)}</strong></div>
                    <div><span style={{ display: "block", color: "#718087", fontSize: "12px" }}>{t("reservations.return")}</span><strong style={{ color: "#263b43", fontSize: "13px" }}>{formatDate(reservation.return_datetime)}</strong></div>
                    <div><span style={{ display: "block", color: "#718087", fontSize: "12px" }}>{t("reservations.duration")}</span><strong style={{ color: "#263b43", fontSize: "13px" }}>{reservation.rental_days} days</strong></div>
                    <div><span style={{ display: "block", color: "#718087", fontSize: "12px" }}>{t("reservations.total")}</span><strong style={{ color: "#263b43", fontSize: "13px" }}>{formatPrice(reservation.total_price, reservation.currency)}</strong></div>
                  </div>
                  <div style={{ marginTop: "18px", borderTop: "1px solid #edf0f1", paddingTop: "14px" }}>
                    <a
                      href={`/my-reservations/${reservation.id}`}
                      style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}
                    >
                      {t("reservations.details")} →
                    </a>
                    {reservation.reservation_status === "Pending" && (
                      <button
                        type="button"
                        onClick={() => void cancelReservation(reservation)}
                        disabled={cancellingId === reservation.id}
                        style={{
                          marginLeft: "18px",
                          border: "1px solid #b94b42",
                          borderRadius: "5px",
                          background: "#fff",
                          color: "#963b32",
                          padding: "8px 12px",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: cancellingId === reservation.id ? "wait" : "pointer",
                          opacity: cancellingId === reservation.id ? 0.6 : 1,
                        }}
                      >
                        {cancellingId === reservation.id ? t("reservations.cancelling") : t("reservations.cancel")}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginTop: "20px" }}>
            <a href="/my-account" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>{t("reservations.back")}</a>
            <a href="/our-fleet" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>{t("reservations.explore")}</a>
          </div>
        </div>
      </section>
    </main>
  );
}
