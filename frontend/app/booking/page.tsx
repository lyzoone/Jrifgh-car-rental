"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../components/LanguageProvider";

const fieldStyle = {
  width: "100%", padding: "13px 14px", border: "1px solid #d8e2e5",
  borderRadius: "8px", background: "#fff", color: "#26363d",
  font: "inherit", marginTop: "7px",
};

const labelStyle = {
  display: "block", color: "#33464e", fontSize: "13px", fontWeight: 600,
};

type LocationOption = {
  id: string;
  name: string;
  location_type: "Office" | "Airport" | "Other";
  city: string;
  country: string;
  pickup_available: boolean;
  return_available: boolean;
};

type VehicleOption = {
  id: string;
  name: string;
  daily_rate: string | number;
  availability_status: "Available" | "Rented" | "Maintenance";
};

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

const initialBooking: BookingDetails = {
  pickupLocationId: "", pickupLocation: "",
  returnLocationId: "", returnLocation: "",
  pickupDate: "", pickupTime: "", returnDate: "", returnTime: "",
  vehicleId: "", vehicle: "",
  fullName: "", email: "", phone: "", notes: "",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label style={labelStyle}>{label}{children}</label>;
}

export default function BookingPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [booking, setBooking] = useState<BookingDetails>(initialBooking);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadBookingOptions() {
      setLoadingOptions(true);
      setLoadError("");
      try {
        const [locationsResponse, vehiclesResponse] = await Promise.all([
          fetch("/api/v1/locations", { cache: "no-store" }),
          fetch("/api/v1/vehicles/search", { cache: "no-store" }),
        ]);

        if (!locationsResponse.ok) {
          throw new Error(`Rental locations could not be loaded (HTTP ${locationsResponse.status}).`);
        }
        if (!vehiclesResponse.ok) {
          throw new Error(`Available vehicles could not be loaded (HTTP ${vehiclesResponse.status}).`);
        }

        const [locationData, vehicleData] = await Promise.all([
          locationsResponse.json() as Promise<LocationOption[]>,
          vehiclesResponse.json() as Promise<VehicleOption[]>,
        ]);

        if (!cancelled) {
          setLocations(locationData);
          setVehicles(vehicleData.filter((vehicle) => vehicle.availability_status === "Available"));
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : "Booking options could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }

    void loadBookingOptions();
    return () => { cancelled = true; };
  }, []);

  function update(field: keyof BookingDetails, value: string) {
    setBooking((current) => ({ ...current, [field]: value }));
  }

  function choosePickupLocation(id: string) {
    const selected = locations.find((location) => location.id === id);
    setBooking((current) => ({
      ...current,
      pickupLocationId: id,
      pickupLocation: selected ? `${selected.name} — ${selected.city}` : "",
    }));
  }

  function chooseReturnLocation(id: string) {
    const selected = locations.find((location) => location.id === id);
    setBooking((current) => ({
      ...current,
      returnLocationId: id,
      returnLocation: selected ? `${selected.name} — ${selected.city}` : "",
    }));
  }

  function chooseVehicle(id: string) {
    const selected = vehicles.find((vehicle) => vehicle.id === id);
    setBooking((current) => ({
      ...current,
      vehicleId: id,
      vehicle: selected ? selected.name : "",
    }));
  }

  function continueToCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sessionStorage.setItem("jrifghBookingDraft", JSON.stringify(booking));
    router.push("/checkout");
  }

  const pickupLocations = locations.filter((location) => location.pickup_available);
  const returnLocations = locations.filter((location) => location.return_available);

  return (
    <main>
      <section style={{ background: "#edf6f7", padding: "58px 20px 48px", textAlign: "center" }}>
        <span className="kicker">{t("booking.kicker")}</span>
        <h1 style={{ color: "#123c49", fontSize: "clamp(34px, 5vw, 48px)", margin: "12px 0" }}>{t("booking.title")}</h1>
        <p style={{ maxWidth: "650px", margin: "0 auto", color: "#61747b", lineHeight: 1.7 }}>
          {t("booking.intro")}
        </p>
      </section>

      <section style={{ maxWidth: "960px", margin: "0 auto", padding: "42px 20px 72px" }}>
        {loadError && (
          <p role="alert" style={{ background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "8px", padding: "14px", fontSize: "13px" }}>
            {loadError} Please refresh this page. If the problem continues, contact the site administrator.
          </p>
        )}

        <form onSubmit={continueToCheckout} style={{ background: "#fff", border: "1px solid #e1e9eb", borderRadius: "16px", padding: "clamp(20px, 4vw, 38px)", boxShadow: "0 12px 35px rgba(20, 57, 66, 0.06)" }}>
          <div style={{ marginBottom: "28px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>{t("booking.step1")}</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>{t("booking.step1help")}</p>
          </div>

          {loadingOptions ? (
            <p style={{ color: "#61747b", fontSize: "13px" }}>{t("booking.load")}</p>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
                <Field label={t("booking.pickup")}>
                  <select required value={booking.pickupLocationId} onChange={(e) => choosePickupLocation(e.target.value)} style={fieldStyle}>
                    <option value="">{t("booking.pickupSelect")}</option>
                    {pickupLocations.map((location) => (
                      <option key={location.id} value={location.id}>{location.name} — {location.city}</option>
                    ))}
                  </select>
                </Field>
                <Field label={t("booking.return")}>
                  <select required value={booking.returnLocationId} onChange={(e) => chooseReturnLocation(e.target.value)} style={fieldStyle}>
                    <option value="">{t("booking.returnSelect")}</option>
                    {returnLocations.map((location) => (
                      <option key={location.id} value={location.id}>{location.name} — {location.city}</option>
                    ))}
                  </select>
                </Field>
                <Field label={t("booking.pickupDate")}><input required type="date" value={booking.pickupDate} onChange={(e) => update("pickupDate", e.target.value)} style={fieldStyle} /></Field>
                <Field label={t("booking.pickupTime")}><input required type="time" value={booking.pickupTime} onChange={(e) => update("pickupTime", e.target.value)} style={fieldStyle} /></Field>
                <Field label={t("booking.returnDate")}><input required type="date" min={booking.pickupDate || undefined} value={booking.returnDate} onChange={(e) => update("returnDate", e.target.value)} style={fieldStyle} /></Field>
                <Field label={t("booking.returnTime")}><input required type="time" value={booking.returnTime} onChange={(e) => update("returnTime", e.target.value)} style={fieldStyle} /></Field>
              </div>

              <div style={{ borderTop: "1px solid #e8eef0", margin: "32px 0 28px" }} />
              <div style={{ marginBottom: "20px" }}>
                <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>{t("booking.step2")}</h2>
                <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>{t("booking.step2help")}</p>
              </div>
              <Field label={t("booking.vehicle")}>
                <select required value={booking.vehicleId} onChange={(e) => chooseVehicle(e.target.value)} style={fieldStyle}>
                  <option value="">{t("booking.vehicleSelect")}</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>
                  ))}
                </select>
              </Field>
              {vehicles.length === 0 && <p style={{ color: "#8a5b22", fontSize: "12px", marginTop: "9px" }}>{t("booking.none")}</p>}
            </>
          )}

          <div style={{ borderTop: "1px solid #e8eef0", margin: "32px 0 28px" }} />
          <div style={{ marginBottom: "20px" }}>
            <h2 style={{ color: "#123c49", fontSize: "23px", margin: "0 0 7px" }}>{t("booking.step3")}</h2>
            <p style={{ color: "#718087", fontSize: "14px", margin: 0 }}>{t("booking.step3help")}</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
            <Field label={t("booking.fullName")}><input required type="text" value={booking.fullName} onChange={(e) => update("fullName", e.target.value)} placeholder={t("booking.fullNamePlaceholder")} style={fieldStyle} /></Field>
            <Field label={t("booking.email")}><input required type="email" value={booking.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" style={fieldStyle} /></Field>
            <Field label={t("booking.phone")}><input required type="tel" value={booking.phone} onChange={(e) => update("phone", e.target.value)} placeholder={t("booking.phonePlaceholder")} style={fieldStyle} /></Field>
          </div>
          <div style={{ marginTop: "20px" }}>
            <Field label={t("booking.extra")}>
              <textarea rows={4} value={booking.notes} onChange={(e) => update("notes", e.target.value)} placeholder={t("booking.extraPlaceholder")} style={{ ...fieldStyle, resize: "vertical" }} />
            </Field>
          </div>

          <div style={{ background: "#f1f7f8", borderRadius: "10px", padding: "16px", marginTop: "26px", color: "#526970", fontSize: "13px", lineHeight: 1.7 }}>
            <strong style={{ color: "#174c58" }}>{t("booking.noticeTitle")}</strong> {t("booking.notice")}
          </div>
          <button type="submit" disabled={loadingOptions || !!loadError || vehicles.length === 0 || pickupLocations.length === 0 || returnLocations.length === 0} style={{ marginTop: "22px", width: "100%", padding: "15px", border: 0, borderRadius: "8px", background: loadingOptions || !!loadError || vehicles.length === 0 || pickupLocations.length === 0 || returnLocations.length === 0 ? "#a9c2c7" : "#08717d", color: "#fff", fontSize: "15px", fontWeight: 700, cursor: loadingOptions || !!loadError || vehicles.length === 0 || pickupLocations.length === 0 || returnLocations.length === 0 ? "not-allowed" : "pointer" }}>
            {t("booking.continue")}
          </button>
        </form>
      </section>
    </main>
  );
}
