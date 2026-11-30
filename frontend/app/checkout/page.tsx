"use client";

import { useEffect, useState } from "react";

type BookingDetails = {
  pickupLocation: string; returnLocation: string; pickupDate: string;
  pickupTime: string; returnDate: string; returnTime: string;
  vehicle: string; fullName: string; email: string; phone: string; notes: string;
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

export default function CheckoutPage() {
  const [booking, setBooking] = useState<BookingDetails | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("jrifghBookingDraft");
    if (saved) {
      try { setBooking(JSON.parse(saved) as BookingDetails); }
      catch { setBooking(null); }
    }
  }, []);

  const dateTime = (date: string, time: string) => date ? `${date} · ${time || "Time not selected"}` : "Not provided";

  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "58px 20px 48px", textAlign: "center" }}>
        <span className="kicker">ONE STEP CLOSER TO YOUR JOURNEY</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(34px, 5vw, 48px)", margin: "12px 0" }}>Review Your Reservation</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          Check your details before continuing. No reservation or payment is submitted in this preview.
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
              <DetailRow label="Vehicle rental" value="To be calculated" />
              <DetailRow label="Additional services" value="To be confirmed" />
              <DetailRow label="Delivery / collection" value="To be confirmed" />
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "20px 0 8px", color: "#123c49" }}>
                <strong>Total</strong><strong style={{ fontSize: "20px" }}>To be calculated</strong>
              </div>
              <p style={{ color: "#718087", fontSize: "12px", lineHeight: 1.7, margin: "8px 0 18px" }}>The final price will be calculated from the confirmed vehicle, rental period, and selected services.</p>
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
