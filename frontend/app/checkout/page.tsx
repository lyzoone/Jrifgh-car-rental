"use client";

import { useEffect, useState } from "react";

type BookingDetails = {
  pickupLocation: string;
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

type VehiclePrice = {
  daily_rate: string | number;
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

function calculateRentalDays(booking: BookingDetails): number | null {
  if (!booking.pickupDate || !booking.pickupTime || !booking.returnDate || !booking.returnTime) {
    return null;
  }

  const pickup = new Date(`${booking.pickupDate}T${booking.pickupTime}:00`);
  const returned = new Date(`${booking.returnDate}T${booking.returnTime}:00`);
  const duration = returned.getTime() - pickup.getTime();

  if (!Number.isFinite(duration) || duration <= 0) return null;
  return Math.max(1, Math.ceil(duration / 86_400_000));
}

function formatMad(amount: number): string {
  return `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)} MAD`;
}

export default function CheckoutPage() {
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [dailyRate, setDailyRate] = useState<number | null>(null);
  const [priceError, setPriceError] = useState("");
  const [loadingPrice, setLoadingPrice] = useState(false);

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

    if (!parsed.vehicleId) {
      setPriceError("The selected vehicle could not be identified. Please return to the booking page and select it again.");
      return;
    }

    let cancelled = false;
    async function loadVehiclePrice() {
      setLoadingPrice(true);
      setPriceError("");
      try {
        const response = await fetch(`/api/v1/vehicles/${encodeURIComponent(parsed.vehicleId)}`, { cache: "no-store" });
        if (!response.ok) throw new Error("The selected vehicle's price could not be loaded.");
        const vehicle = await response.json() as VehiclePrice;
        const rate = Number(vehicle.daily_rate);
        if (!Number.isFinite(rate) || rate < 0) throw new Error("The selected vehicle has an invalid daily rate.");
        if (!cancelled) setDailyRate(rate);
      } catch (error) {
        if (!cancelled) setPriceError(error instanceof Error ? error.message : "The rental estimate could not be calculated.");
      } finally {
        if (!cancelled) setLoadingPrice(false);
      }
    }

    void loadVehiclePrice();
    return () => { cancelled = true; };
  }, []);

  const rentalDays = booking ? calculateRentalDays(booking) : null;
  const estimatedBase = dailyRate !== null && rentalDays !== null ? dailyRate * rentalDays : null;
  const dateTime = (date: string, time: string) => date ? `${date} · ${time || "Time not selected"}` : "Not provided";

  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "58px 20px 48px", textAlign: "center" }}>
        <span className="kicker">ONE STEP CLOSER TO YOUR JOURNEY</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(34px, 5vw, 48px)", margin: "12px 0" }}>Review Your Reservation</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          Check your details and estimated rental price before continuing. No reservation or payment is submitted in this preview.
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
                  Online card payment will be securely handled by Stripe when payment processing is implemented. This preview does not collect or store card details.
                </p>
                <div style={{ background: "#f1f7f8", borderRadius: "9px", padding: "15px" }}>
                  <strong style={{ display: "block", color: "#174c58", fontSize: "14px" }}>Secure payment with Stripe</strong>
                  <span style={{ color: "#718087", fontSize: "12px" }}>Payment integration will be added later</span>
                </div>
              </div>
            </div>

            <aside style={panelStyle}>
              <h2 style={{ color: "#123c49", fontSize: "21px", margin: "0 0 18px" }}>Price summary</h2>
              {loadingPrice ? (
                <p style={{ color: "#718087", fontSize: "13px" }}>Loading vehicle rate...</p>
              ) : priceError ? (
                <p role="alert" style={{ color: "#963b32", fontSize: "13px" }}>{priceError}</p>
              ) : (
                <>
                  <DetailRow label="Daily vehicle rate" value={dailyRate !== null ? formatMad(dailyRate) : "Unavailable"} />
                  <DetailRow label="Rental duration" value={rentalDays !== null ? `${rentalDays} day${rentalDays === 1 ? "" : "s"}` : "Check your dates and times"} />
                  <DetailRow label="Base rental estimate" value={estimatedBase !== null ? formatMad(estimatedBase) : "Unavailable"} />
                </>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "20px 0 8px", color: "#123c49" }}>
                <strong>Estimated total</strong>
                <strong style={{ fontSize: "20px" }}>{estimatedBase !== null ? formatMad(estimatedBase) : "Not available"}</strong>
              </div>
              <p style={{ color: "#718087", fontSize: "12px", lineHeight: 1.7, margin: "8px 0 18px" }}>
                This is a base rental estimate only. Applicable discounts, additional charges, taxes, and pickup or delivery fees must be confirmed before a final quote.
              </p>
              <button type="button" disabled style={{ width: "100%", padding: "15px", border: 0, borderRadius: "8px", background: "#a9c2c7", color: "#fff", fontSize: "14px", fontWeight: 700, cursor: "not-allowed" }}>
                Confirm & Pay — Coming Soon
              </button>
              <p style={{ color: "#829096", fontSize: "11px", lineHeight: 1.6, textAlign: "center", margin: "13px 0 0" }}>This is a preview. No reservation or payment will be submitted.</p>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
