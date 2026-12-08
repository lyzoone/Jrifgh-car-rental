"use client";

import { useEffect, useRef, useState } from "react";

type GuestReservation = {
  reservation_number: string;
  reservation_status: string;
  customer_name: string;
  vehicle_name: string;
  vehicle_brand: string;
  vehicle_model: string;
  pickup_location: string;
  return_location: string;
  pickup_datetime: string;
  return_datetime: string;
  rental_days: number;
  total_price: string | number;
  currency: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatPrice(value: string | number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value)) + " " + currency;
}

export default function GuestReservationPage() {
  const tokenRef = useRef<string | null>(null);
  const [reservation, setReservation] = useState<GuestReservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadReservation() {
      // Keep the token in a ref before removing it from the URL. React Strict
      // Mode replays effects in development; the ref lets the second setup
      // reuse the token instead of incorrectly reporting a missing link.
      let token = tokenRef.current;
      if (!token) {
        const fragment = window.location.hash.slice(1);
        const params = new URLSearchParams(fragment);
        token = params.get("token");

        if (token) {
          tokenRef.current = token;
          // Remove the bearer token from the visible address bar immediately.
          window.history.replaceState(null, "", window.location.pathname);
        }
      }

      if (!token) {
        setError("This private reservation link is missing or incomplete. Please open the link from your JRIFGH email.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/v1/reservations/guest/access", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ token }),
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            typeof result.detail === "string"
              ? result.detail
              : "This private reservation link is invalid or has expired."
          );
        }
        if (!cancelled) setReservation(result as GuestReservation);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Your reservation could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadReservation();
    return () => { cancelled = true; };
  }, []);

  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "54px 20px 42px", textAlign: "center" }}>
        <span className="kicker">PRIVATE GUEST ACCESS</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(30px, 5vw, 44px)", margin: "12px 0" }}>Your JRIFGH Reservation</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          This private page is available only through the secure link sent to your booking email.
        </p>
      </section>

      <section style={{ maxWidth: "820px", margin: "0 auto", padding: "38px 20px 70px" }}>
        <div style={{ background: "#fff", border: "1px solid #e1e9eb", borderRadius: "12px", padding: "clamp(20px, 4vw, 32px)" }}>
          {loading ? (
            <p role="status" style={{ textAlign: "center", color: "#61747b" }}>Securely loading your reservation...</p>
          ) : error ? (
            <div role="alert" style={{ color: "#963b32", textAlign: "center", lineHeight: 1.7 }}>
              <strong>We could not open this reservation.</strong>
              <p>{error}</p>
              <p>Please use the latest JRIFGH reservation email or contact our support team.</p>
            </div>
          ) : reservation ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", borderBottom: "1px solid #e8eef0", paddingBottom: "18px" }}>
                <div>
                  <span style={{ color: "#718087", fontSize: "12px" }}>Reservation reference</span>
                  <h2 style={{ color: "#17323b", margin: "5px 0 0", fontSize: "21px" }}>{reservation.reservation_number}</h2>
                </div>
                <span style={{ background: "#edf6f7", color: "#17515c", borderRadius: "20px", padding: "7px 13px", fontSize: "12px", fontWeight: 700 }}>{reservation.reservation_status}</span>
              </div>

              <div style={{ display: "grid", gap: "14px", marginTop: "20px" }}>
                <DetailRow label="Customer" value={reservation.customer_name} />
                <DetailRow label="Vehicle" value={`${reservation.vehicle_brand} ${reservation.vehicle_model} · ${reservation.vehicle_name}`} />
                <DetailRow label="Pick-up" value={`${formatDate(reservation.pickup_datetime)} · ${reservation.pickup_location}`} />
                <DetailRow label="Return" value={`${formatDate(reservation.return_datetime)} · ${reservation.return_location}`} />
                <DetailRow label="Rental duration" value={`${reservation.rental_days} day(s)`} />
                <DetailRow label="Recorded total" value={formatPrice(reservation.total_price, reservation.currency)} />
              </div>

              <div style={{ background: "#f1f7f8", borderRadius: "9px", padding: "16px", marginTop: "22px", color: "#526970", fontSize: "13px", lineHeight: 1.7 }}>
                Your reservation is currently <strong>{reservation.reservation_status}</strong>. Payment and final confirmation are not complete. Online payment will be available here after JRIFGH completes its payment integration.
              </div>
            </>
          ) : null}
        </div>
        <p style={{ textAlign: "center", marginTop: "18px", color: "#829096", fontSize: "12px" }}>
          Never forward your private reservation link. Anyone who has the link may be able to view this reservation until it expires.
        </p>
      </section>
    </main>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "14px", paddingBottom: "12px", borderBottom: "1px solid #edf1f2" }}>
      <span style={{ color: "#718087", fontSize: "13px" }}>{label}</span>
      <strong style={{ color: "#263b43", fontSize: "13px", textAlign: "right" }}>{value}</strong>
    </div>
  );
}
