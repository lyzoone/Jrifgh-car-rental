"use client";

import { useEffect, useState } from "react";

type BookingDetails = {
  pickupLocationId: string;
  pickupLocation: string;
  returnLocationId: string;
  returnLocation: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  vehicleId: string;
  vehicle: string;
  fullName: string;
  email: string;
  phone: string;
  notes: string;
};

type GuestReservationResult = {
  message: string;
  reservation_number: string;
  reservation_status: string;
  total_price: string | number;
  currency: string;
  email_sent?: boolean;
};

type ReservationQuote = {
  rental_days: number;
  daily_rate: string | number;
  currency: string;
  base_amount: string | number;
  discount_amount: string | number;
  additional_charges: string | number;
  tax_amount: string | number;
  total_price: string | number;
};

const panelStyle = {
  background: "#fff", border: "1px solid #e1e9eb", borderRadius: "14px",
  padding: "clamp(20px, 3vw, 30px)", boxShadow: "0 10px 30px rgba(20, 57, 66, 0.05)",
};

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "13px 0", borderBottom: "1px solid #edf1f2", fontSize: "14px" }}>
      <span style={{ color: "#718087" }}>{label}</span>
      <strong style={{ color: "#263b43", textAlign: "right" }}>{value || "Not provided"}</strong>
    </div>
  );
}

function formatMad(amount: number): string {
  return `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)} MAD`;
}

export default function CheckoutPage() {
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [quote, setQuote] = useState<ReservationQuote | null>(null);
  const [priceError, setPriceError] = useState("");
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [reservationResult, setReservationResult] = useState<GuestReservationResult | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("jrifghBookingDraft");
    if (!saved) return;

    let parsed: BookingDetails;
    try {
      parsed = JSON.parse(saved) as BookingDetails;
    } catch {
      setBooking(null);
      return;
    }

    setBooking(parsed);

    if (!parsed.vehicleId || !parsed.pickupLocationId || !parsed.returnLocationId ||
        !parsed.pickupDate || !parsed.pickupTime || !parsed.returnDate || !parsed.returnTime) {
      setPriceError("Some booking details are missing. Please return to the booking page and check your selections.");
      return;
    }

    let cancelled = false;
    async function loadServerQuote() {
      setLoadingPrice(true);
      setPriceError("");
      try {
        const response = await fetch("/api/v1/reservations/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            vehicle_id: parsed.vehicleId,
            pickup_location_id: parsed.pickupLocationId,
            return_location_id: parsed.returnLocationId,
            pickup_datetime: `${parsed.pickupDate}T${parsed.pickupTime}:00`,
            return_datetime: `${parsed.returnDate}T${parsed.returnTime}:00`,
            special_requests: parsed.notes || null,
          }),
        });
        const result = await response.json();
        if (!response.ok) {
          const detail = typeof result.detail === "string"
            ? result.detail
            : "The booking could not be priced. Please review your dates and selections.";
          throw new Error(detail);
        }
        if (!cancelled) setQuote(result as ReservationQuote);
      } catch (error) {
        if (!cancelled) setPriceError(error instanceof Error ? error.message : "The rental estimate could not be calculated.");
      } finally {
        if (!cancelled) setLoadingPrice(false);
      }
    }

    void loadServerQuote();
    return () => { cancelled = true; };
  }, []);


  async function submitGuestReservation() {
    if (!booking || !quote || submitting || reservationResult) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const customerResponse = await fetch("/api/v1/customers/me", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const isSignedIn = customerResponse.ok;
      if (!isSignedIn && customerResponse.status !== 401) {
        throw new Error("We could not verify your account. Please refresh the page and try again.");
      }

      const reservationResponse = await fetch(
        isSignedIn ? "/api/v1/reservations" : "/api/v1/reservations/guest",
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            ...(isSignedIn ? {} : {
              full_name: booking.fullName,
              email: booking.email,
              phone: booking.phone,
            }),
            vehicle_id: booking.vehicleId,
            pickup_location_id: booking.pickupLocationId,
            return_location_id: booking.returnLocationId,
            pickup_datetime: `${booking.pickupDate}T${booking.pickupTime}:00`,
            return_datetime: `${booking.returnDate}T${booking.returnTime}:00`,
            special_requests: booking.notes || null,
          }),
        },
      );
      const result = await reservationResponse.json();
      if (!reservationResponse.ok) {
        const detail = typeof result.detail === "string" ? result.detail : "Your reservation could not be submitted. Please review your details and try again.";
        throw new Error(detail);
      }
      setReservationResult(result as GuestReservationResult);
      if (isSignedIn) {
        if (typeof result.id !== "string") {
          throw new Error("Your reservation was saved, but its secure payment page could not be opened. Please use My Reservations.");
        }
        window.location.assign(`/my-reservations/${result.id}`);
        return;
      }

      if (typeof result.access_token !== "string") {
        throw new Error("Your reservation was saved, but its private payment link could not be created. Please contact JRIFGH.");
      }
      window.location.assign(`/guest-reservation#token=${encodeURIComponent(result.access_token)}`);
      return;
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Your reservation could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  const dateTime = (date: string, time: string) => date ? `${date} · ${time || "Time not selected"}` : "Not provided";

  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "58px 20px 48px", textAlign: "center" }}>
        <span className="kicker">ONE STEP CLOSER TO YOUR JOURNEY</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(34px, 5vw, 48px)", margin: "12px 0" }}>Review Your Reservation</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          Check your details and the price calculated by JRIFGH before continuing. Requesting a quote does not create a reservation or take payment.
        </p>
      </section>

      <section style={{ maxWidth: "1080px", margin: "0 auto", padding: "42px 20px 72px" }}>
        {!booking ? (
          <div style={{ ...panelStyle, textAlign: "center" }}>
            <h2 style={{ color: "#123c49", marginTop: 0 }}>No booking details found</h2>
            <p style={{ color: "#718087", lineHeight: 1.7 }}>Please complete the Booking page first. Your booking details will appear here after you continue to checkout.</p>
            <a href="/booking" style={{ display: "inline-block", background: "#08717d", color: "#fff", padding: "13px 22px", borderRadius: "8px", textDecoration: "none", fontWeight: 700 }}>Go to Booking</a>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 310px), 1fr))", gap: "24px", alignItems: "start" }}>
            <div style={{ display: "grid", gap: "22px" }}>
              <div style={panelStyle}>
                <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 18px" }}>1. Reservation details</h2>
                <div style={{ background: "#f1f7f8", borderRadius: "9px", padding: "17px", marginBottom: "16px" }}>
                  <span className="kicker" style={{ marginBottom: "8px" }}>SELECTED VEHICLE</span>
                  <strong style={{ color: "#174c58", fontSize: "18px" }}>{booking.vehicle}</strong>
                </div>
                <DetailRow label="Pick-up location" value={booking.pickupLocation} />
                <DetailRow label="Return location" value={booking.returnLocation} />
                <DetailRow label="Pick-up date & time" value={dateTime(booking.pickupDate, booking.pickupTime)} />
                <DetailRow label="Return date & time" value={dateTime(booking.returnDate, booking.returnTime)} />
                {booking.notes && <DetailRow label="Additional information" value={booking.notes} />}
                <a href="/booking" style={{ display: "inline-block", marginTop: "18px", color: "#08717d", fontSize: "13px", fontWeight: 700 }}>← Edit booking details</a>
              </div>

              <div style={panelStyle}>
                <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 18px" }}>2. Customer information</h2>
                <DetailRow label="Full name" value={booking.fullName} />
                <DetailRow label="Email address" value={booking.email} />
                <DetailRow label="Phone number" value={booking.phone} />
              </div>

              <div style={panelStyle}>
                <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 8px" }}>3. Payment</h2>
                <p style={{ color: "#718087", fontSize: "13px", lineHeight: 1.7, margin: "0 0 16px" }}>
                  Submit your reservation and continue directly to its secure payment page. You can book as a guest or while signed in.
                </p>
                <div style={{ background: "#f1f7f8", borderRadius: "9px", padding: "15px" }}>
                  <strong style={{ display: "block", color: "#174c58", fontSize: "14px" }}>Secure payment step follows reservation</strong>
                  <span style={{ color: "#718087", fontSize: "12px" }}>Your reservation is saved as Pending. You will be taken straight to the payment page to complete checkout.</span>
                </div>
              </div>
            </div>

            <aside style={panelStyle}>
              <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 18px" }}>Price summary</h2>
              {loadingPrice ? (
                <p style={{ color: "#718087", fontSize: "13px" }}>Calculating your quote using JRIFGH pricing...</p>
              ) : priceError ? (
                <p role="alert" style={{ color: "#963b32", fontSize: "13px" }}>{priceError}</p>
              ) : (
                <>
                  <DetailRow label="Daily vehicle rate" value={quote ? formatMad(Number(quote.daily_rate)) : "Unavailable"} />
                  <DetailRow label="Rental duration" value={quote ? `${quote.rental_days} day${quote.rental_days === 1 ? "" : "s"}` : "Unavailable"} />
                  <DetailRow label="Base rental" value={quote ? formatMad(Number(quote.base_amount)) : "Unavailable"} />
                  <DetailRow label="Discounts" value={quote ? `−${formatMad(Number(quote.discount_amount))}` : "Unavailable"} />
                  <DetailRow label="Additional charges" value={quote ? formatMad(Number(quote.additional_charges)) : "Unavailable"} />
                  <DetailRow label="Taxes" value={quote ? formatMad(Number(quote.tax_amount)) : "Unavailable"} />
                </>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "20px 0 8px", color: "#123c49" }}>
                <strong>Estimated total</strong>
                <strong style={{ fontSize: "20px" }}>{quote ? formatMad(Number(quote.total_price)) : "Not available"}</strong>
              </div>
              <p style={{ color: "#718087", fontSize: "12px", lineHeight: 1.7, margin: "8px 0 18px" }}>
                This quote is calculated by the JRIFGH server using the current vehicle rate and active pricing rules. Any separately agreed pickup or delivery fee is not included unless configured as a pricing rule.
              </p>
              {reservationResult ? (
                <div role="status" style={{ background: "#edf7f1", border: "1px solid #b9ddc6", borderRadius: "9px", padding: "16px", marginTop: "14px" }}>
                  <strong style={{ display: "block", color: "#17633b", marginBottom: "7px" }}>Reservation request received</strong>
                  <span style={{ display: "block", color: "#315b43", fontSize: "13px" }}>Reference: <strong>{reservationResult.reservation_number}</strong></span>
                  <span style={{ display: "block", color: "#315b43", fontSize: "13px", marginTop: "5px" }}>Recorded total: <strong>{formatMad(Number(reservationResult.total_price))}</strong></span>
                  <span style={{ display: "block", color: "#526970", fontSize: "12px", marginTop: "7px" }}>Status: Pending — payment and final confirmation are not complete.</span>
                  {reservationResult.email_sent === true ? (
                    <span style={{ display: "block", color: "#315b43", fontSize: "12px", marginTop: "8px" }}>We sent a private View My Reservation link to your email. It remains valid through your rental period. Please check your inbox.</span>
                  ) : reservationResult.email_sent === false ? (
                    <span style={{ display: "block", color: "#8a4b20", fontSize: "12px", marginTop: "8px" }}>Your reservation is saved, but the email could not be sent. Please contact JRIFGH and provide your reference.</span>
                  ) : (
                    <span style={{ display: "block", color: "#526970", fontSize: "12px", marginTop: "8px" }}>You can view this reservation from My Reservations after signing in.</span>
                  )}
                </div>
              ) : (
                <>
                  {submitError && <p role="alert" style={{ color: "#963b32", fontSize: "13px" }}>{submitError}</p>}
                  <button
                    type="button"
                    onClick={submitGuestReservation}
                    disabled={!quote || loadingPrice || !!priceError || submitting}
                    style={{ width: "100%", padding: "15px", border: 0, borderRadius: "8px", background: !quote || loadingPrice || !!priceError || submitting ? "#a9c2c7" : "#08717d", color: "#fff", fontSize: "14px", fontWeight: 700, cursor: !quote || loadingPrice || !!priceError || submitting ? "not-allowed" : "pointer" }}
                  >
                    {submitting ? "Submitting reservation..." : "Submit Reservation"}
                  </button>
                </>
              )}
              <p style={{ color: "#829096", fontSize: "11px", lineHeight: 1.6, textAlign: "center", margin: "13px 0 0" }}>Your reservation is saved first, then you continue directly to its secure payment page.</p>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
