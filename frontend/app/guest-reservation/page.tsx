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

type PaymentCheckout = {
  payment_id: string;
  amount: string | number;
  currency: string;
  mode: "sandbox" | "live";
  checkout_url: string | null;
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
  const [paymentCheckout, setPaymentCheckout] = useState<PaymentCheckout | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");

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

  async function startGuestCheckout() {
    const token = tokenRef.current;
    if (!token || !reservation || paymentLoading) return;
    setPaymentLoading(true);
    setPaymentError("");
    setPaymentMessage("");
    try {
      const response = await fetch("/api/v1/payments/guest/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : "Checkout could not be started.");
      }
      const checkout = result as PaymentCheckout;
      if (checkout.mode === "live" && checkout.checkout_url) {
        window.location.assign(checkout.checkout_url);
        return;
      }
      if (checkout.mode !== "sandbox") {
        throw new Error("A secure payment session was not returned. No payment was made.");
      }
      setPaymentCheckout(checkout);
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Checkout could not be started.");
    } finally {
      setPaymentLoading(false);
    }
  }

  async function completeGuestSandboxPayment(outcome: "success" | "failure") {
    const token = tokenRef.current;
    if (!token || !paymentCheckout || paymentLoading) return;
    setPaymentLoading(true);
    setPaymentError("");
    setPaymentMessage("");
    try {
      const response = await fetch(
        `/api/v1/payments/guest/${paymentCheckout.payment_id}/sandbox/complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ token, outcome }),
        }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : "The payment result could not be recorded.");
      }
      if (outcome === "success" && result.payment_status === "Paid") {
        setReservation(current => current ? { ...current, reservation_status: "Confirmed" } : current);
        setPaymentMessage("Payment successful. Your reservation is confirmed.");
      } else {
        setPaymentMessage("Payment was marked as failed. Your reservation remains Pending. You can try again.");
      }
      setPaymentCheckout(null);
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "The payment result could not be recorded.");
    } finally {
      setPaymentLoading(false);
    }
  }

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

              {reservation.reservation_status === "Confirmed" && (
                <div role="status" style={{ background: "#edf7f1", border: "1px solid #b9ddc6", borderRadius: "10px", padding: "22px", marginTop: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: "38px", height: "38px", borderRadius: "50%", background: "#d8eee0", color: "#17633b", fontSize: "23px", fontWeight: 800 }}>✓</span>
                    <div>
                      <strong style={{ display: "block", color: "#17633b", fontSize: "19px" }}>Your reservation is confirmed!</strong>
                      <span style={{ color: "#315b43", fontSize: "13px" }}>Your booking is confirmed. Keep this reference for your records.</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "18px" }}>
                    <button type="button" onClick={() => window.print()} style={{ border: "1px solid #9fc9ad", borderRadius: "7px", background: "#fff", color: "#17633b", padding: "11px 15px", fontWeight: 700, cursor: "pointer" }}>Print / Save Confirmation</button>
                    <a href="/" style={{ display: "inline-block", borderRadius: "7px", background: "#08717d", color: "#fff", padding: "11px 15px", fontWeight: 700, textDecoration: "none" }}>Return to Homepage</a>
                  </div>
                </div>
              )}

              <div style={{ display: "grid", gap: "14px", marginTop: "20px" }}>
                <DetailRow label="Customer" value={reservation.customer_name} />
                <DetailRow label="Vehicle" value={`${reservation.vehicle_brand} ${reservation.vehicle_model} · ${reservation.vehicle_name}`} />
                <DetailRow label="Pick-up" value={`${formatDate(reservation.pickup_datetime)} · ${reservation.pickup_location}`} />
                <DetailRow label="Return" value={`${formatDate(reservation.return_datetime)} · ${reservation.return_location}`} />
                <DetailRow label="Rental duration" value={`${reservation.rental_days} day(s)`} />
                <DetailRow label="Recorded total" value={formatPrice(reservation.total_price, reservation.currency)} />
              </div>

              <div style={{ background: "#f1f7f8", borderRadius: "9px", padding: "18px", marginTop: "22px", color: "#526970", fontSize: "13px", lineHeight: 1.7 }}>
                {reservation.reservation_status === "Confirmed" ? (
                  <strong style={{ color: "#17633b" }}>Payment successful. Your reservation is confirmed.</strong>
                ) : (
                  <>
                    <strong style={{ display: "block", color: "#174c58", marginBottom: "6px" }}>Complete your payment</strong>
                    Your reservation is Pending until payment succeeds. Continue below to open secure checkout.
                    {!paymentCheckout ? (
                      <button
                        type="button"
                        onClick={startGuestCheckout}
                        disabled={paymentLoading}
                        style={{ width: "100%", marginTop: "14px", padding: "13px", border: 0, borderRadius: "8px", background: paymentLoading ? "#a9c2c7" : "#08717d", color: "#fff", fontWeight: 700, cursor: paymentLoading ? "not-allowed" : "pointer" }}
                      >
                        {paymentLoading ? "Preparing checkout..." : "Pay Now"}
                      </button>
                    ) : (
                      <>
                        <p style={{ margin: "12px 0", color: "#174c58" }}>
                          Sandbox checkout: {formatPrice(paymentCheckout.amount, paymentCheckout.currency)}
                        </p>
                        <button
                          type="button"
                          onClick={() => completeGuestSandboxPayment("success")}
                          disabled={paymentLoading}
                          style={{ width: "100%", padding: "12px", border: 0, borderRadius: "8px", background: "#08717d", color: "#fff", fontWeight: 700, cursor: paymentLoading ? "not-allowed" : "pointer" }}
                        >
                          Simulate Successful Payment
                        </button>
                        <button
                          type="button"
                          onClick={() => completeGuestSandboxPayment("failure")}
                          disabled={paymentLoading}
                          style={{ width: "100%", marginTop: "9px", padding: "12px", border: "1px solid #d7e1e4", borderRadius: "8px", background: "#fff", color: "#526970", fontWeight: 700, cursor: paymentLoading ? "not-allowed" : "pointer" }}
                        >
                          Simulate Failed Payment
                        </button>
                      </>
                    )}
                  </>
                )}
                {paymentError && <p role="alert" style={{ color: "#963b32", margin: "12px 0 0" }}>{paymentError}</p>}
                {paymentMessage && <p role="status" style={{ color: "#315b43", margin: "12px 0 0" }}>{paymentMessage}</p>}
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
