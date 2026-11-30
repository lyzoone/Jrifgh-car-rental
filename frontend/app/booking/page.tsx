"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const fieldStyle = {
  width: "100%", padding: "13px 14px", border: "1px solid #d8e2e5",
  borderRadius: "8px", background: "#fff", color: "#26363d",
  font: "inherit", marginTop: "7px",
};

const labelStyle = {
  display: "block", color: "#33464e", fontSize: "13px", fontWeight: 600,
};

type BookingDetails = {
  pickupLocation: string; returnLocation: string; pickupDate: string;
  pickupTime: string; returnDate: string; returnTime: string;
  vehicle: string; fullName: string; email: string; phone: string; notes: string;
};

const initialBooking: BookingDetails = {
  pickupLocation: "", returnLocation: "", pickupDate: "", pickupTime: "",
  returnDate: "", returnTime: "", vehicle: "", fullName: "", email: "",
  phone: "", notes: "",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label style={labelStyle}>{label}{children}</label>;
}

export default function BookingPage() {
  const router = useRouter();
  const [booking, setBooking] = useState<BookingDetails>(initialBooking);

  function update(field: keyof BookingDetails, value: string) {
    setBooking((current) => ({ ...current, [field]: value }));
  }

  function continueToCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sessionStorage.setItem("jrifghBookingDraft", JSON.stringify(booking));
    router.push("/checkout");
  }

  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "58px 20px 48px", textAlign: "center" }}>
        <span className="kicker">LET'S PLAN YOUR JOURNEY</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(34px, 5vw, 48px)", margin: "12px 0" }}>Book Your Rental</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          Share your travel details and preferred vehicle. Review your information on the next page.
        </p>
      </section>

      <section style={{ maxWidth: "960px", margin: "0 auto", padding: "42px 20px 72px" }}>
        <form onSubmit={continueToCheckout} style={{ background: "#fff", border: "1px solid #e1e9eb", borderRadius: "16px", padding: "clamp(20px, 4vw, 38px)", boxShadow: "0 12px 35px rgba(20, 57, 66, 0.06)" }}>
          <div style={{ marginBottom: "28px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>1. Your journey</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>Where and when would you like to collect and return the car?</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
            <Field label="Pick-up location">
              <select required value={booking.pickupLocation} onChange={(e) => update("pickupLocation", e.target.value)} style={fieldStyle}>
                <option value="">Select pick-up location</option><option>Rabat–Salé Airport</option><option>JRIFGH Office</option><option>Other location (to be arranged)</option>
              </select>
            </Field>
            <Field label="Return location">
              <select required value={booking.returnLocation} onChange={(e) => update("returnLocation", e.target.value)} style={fieldStyle}>
                <option value="">Select return location</option><option>Rabat–Salé Airport</option><option>JRIFGH Office</option><option>Other location (to be arranged)</option>
              </select>
            </Field>
            <Field label="Pick-up date"><input required type="date" value={booking.pickupDate} onChange={(e) => update("pickupDate", e.target.value)} style={fieldStyle} /></Field>
            <Field label="Pick-up time"><input required type="time" value={booking.pickupTime} onChange={(e) => update("pickupTime", e.target.value)} style={fieldStyle} /></Field>
            <Field label="Return date"><input required type="date" min={booking.pickupDate || undefined} value={booking.returnDate} onChange={(e) => update("returnDate", e.target.value)} style={fieldStyle} /></Field>
            <Field label="Return time"><input required type="time" value={booking.returnTime} onChange={(e) => update("returnTime", e.target.value)} style={fieldStyle} /></Field>
          </div>

          <div style={{ borderTop: "1px solid #e8eef0", margin: "32px 0 28px" }} />
          <div style={{ marginBottom: "20px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>2. Choose a vehicle</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>Final availability will be confirmed by our team.</p>
          </div>
          <Field label="Preferred vehicle">
            <select required value={booking.vehicle} onChange={(e) => update("vehicle", e.target.value)} style={fieldStyle}>
              <option value="">Select a vehicle</option><option>Dacia Logan</option><option>Dacia Duster</option><option>Peugeot 208</option><option>Renault Clio 5</option><option>Hyundai Tucson</option><option>Dacia Sandero</option><option>I'm open to recommendations</option>
            </select>
          </Field>

          <div style={{ borderTop: "1px solid #e8eef0", margin: "32px 0 28px" }} />
          <div style={{ marginBottom: "20px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>3. Your contact details</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>We need these details to identify your request.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
            <Field label="Full name"><input required type="text" value={booking.fullName} onChange={(e) => update("fullName", e.target.value)} placeholder="Your full name" style={fieldStyle} /></Field>
            <Field label="Email address"><input required type="email" value={booking.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" style={fieldStyle} /></Field>
            <Field label="Phone number"><input required type="tel" value={booking.phone} onChange={(e) => update("phone", e.target.value)} placeholder="Your phone number" style={fieldStyle} /></Field>
          </div>
          <div style={{ marginTop: "20px" }}>
            <Field label="Additional information (optional)">
              <textarea rows={4} value={booking.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Flight details, delivery requests, or questions..." style={{ ...fieldStyle, resize: "vertical" }} />
            </Field>
          </div>

          <div style={{ background: "#f1f7f8", borderRadius: "10px", padding: "16px", marginTop: "26px", color: "#526970", fontSize: "13px", lineHeight: 1.7 }}>
            <strong style={{ color: "#174c58" }}>Please note:</strong> This is a development preview. Your details are kept temporarily in this browser only. Continuing does not submit a booking, reserve a vehicle, or take payment.
          </div>
          <button type="submit" style={{ marginTop: "22px", width: "100%", padding: "15px", border: 0, borderRadius: "8px", background: "#08717d", color: "#fff", fontSize: "15px", fontWeight: 700, cursor: "pointer" }}>
            Continue to Checkout
          </button>
        </form>
      </section>
    </main>
  );
}
