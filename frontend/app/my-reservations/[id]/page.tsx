"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useLanguage } from "../../components/LanguageProvider";

type Reservation = {
  id: string;
  reservation_number: string;
  vehicle_id: string;
  pickup_location_id: string;
  return_location_id: string;
  pickup_datetime: string;
  return_datetime: string;
  rental_days: number;
  daily_rate: string | number;
  currency: string;
  base_amount: string | number;
  discount_amount: string | number;
  additional_charges: string | number;
  tax_amount: string | number;
  total_price: string | number;
  reservation_status: string;
  special_requests?: string | null;
  created_at: string;
};


type PaymentCheckout = {
  payment_id: string;
  reservation_id: string;
  amount: string | number;
  currency: string;
  payment_provider: string;
  payment_status: "Pending";
  mode: "sandbox" | "live";
  checkout_url?: string | null;
  sandbox_completion_path?: string | null;
};

type ReservationStatusHistory = {
  id: string;
  old_status: string | null;
  new_status: string;
  change_reason: string | null;
  created_at: string;
};

type Vehicle = {
  id: string;
  name: string;
  brand: string;
  model: string;
  year?: number | null;
  transmission: string;
  fuel_type: string;
  seats: number;
  luggage_capacity: number;
};

type Location = {
  id: string;
  name: string;
  location_type: string;
  city: string;
  country: string;
};

type CustomerReview = {
  id: string;
  reservation_id: string;
  rating: number;
  comment: string;
  review_status: "Pending" | "Approved" | "Rejected";
  created_at: string;
};

function date(value: string, language: string) {
  const locale = language === "ar" ? "ar-MA" : language === "fr" ? "fr-FR" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function money(value: string | number, currency: string, language: string) {
  const locale = language === "ar" ? "ar-MA" : language === "fr" ? "fr-FR" : "en-US";
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value)) + " " + currency;
}

function ReservationDetailsContent() {
  const { t, language } = useLanguage();
  const params = useParams<{ id: string }>();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [statusHistory, setStatusHistory] = useState<ReservationStatusHistory[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentCheckout, setPaymentCheckout] = useState<PaymentCheckout | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [existingReview, setExistingReview] = useState<CustomerReview | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDetails() {
      try {
        const response = await fetch(`/api/v1/reservations/${params.id}`, {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (response.status === 401) {
          throw new Error(t("reservation.signin"));
        }
        const data = await response.json();
        if (!response.ok) {
          throw new Error(typeof data.detail === "string" ? data.detail : t("reservation.loadError"));
        }

        const [vehicleResponse, locationsResponse, historyResponse] = await Promise.all([
          fetch(`/api/v1/vehicles/${data.vehicle_id}`, { cache: "no-store" }),
          fetch("/api/v1/locations", { cache: "no-store" }),
          fetch(`/api/v1/reservations/${params.id}/status-history`, { credentials: "same-origin", cache: "no-store" }),
        ]);
        if (!vehicleResponse.ok || !locationsResponse.ok || !historyResponse.ok) {
          throw new Error("The reservation was found, but some reservation details could not be loaded. Please try again.");
        }
        const [vehicleData, locationData, historyData] = await Promise.all([
          vehicleResponse.json(),
          locationsResponse.json(),
          historyResponse.json(),
        ]);

        if (!cancelled) {
          setReservation(data as Reservation);
          setVehicle(vehicleData as Vehicle);
          setLocations(locationData as Location[]);
          setStatusHistory(historyData as ReservationStatusHistory[]);
          void fetch("/api/v1/reviews/mine", {
            credentials: "same-origin",
            cache: "no-store",
          }).then(async (res) => {
            if (!res.ok) return;
            const reviews = await res.json() as CustomerReview[];
            if (!cancelled && Array.isArray(reviews)) {
              setExistingReview(
                reviews.find((review) => review.reservation_id === data.id) ?? null
              );
            }
          }).catch(() => undefined);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Reservation details could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (params.id) void loadDetails();
    return () => { cancelled = true; };
  }, [params.id]);


  async function startSandboxCheckout() {
    if (!reservation || paymentLoading) return;
    setPaymentLoading(true);
    setPaymentError("");
    setPaymentMessage("");
    try {
      const response = await fetch("/api/v1/payments/checkout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ reservation_id: reservation.id }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : t("reservation.checkoutError"));
      }
      const checkout = result as PaymentCheckout;
      if (checkout.mode !== "sandbox" || !checkout.sandbox_completion_path) {
        throw new Error(t("reservation.sandboxMissing"));
      }
      setPaymentCheckout(checkout);
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Checkout could not be started.");
    } finally {
      setPaymentLoading(false);
    }
  }

  async function completeSandboxPayment(outcome: "success" | "failure") {
    if (!paymentCheckout || paymentLoading) return;
    setPaymentLoading(true);
    setPaymentError("");
    setPaymentMessage("");
    try {
      const response = await fetch(paymentCheckout.sandbox_completion_path!, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ outcome }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : t("reservation.sandboxResultError"));
      }
      if (result.payment_status === "Paid") {
        setReservation((current) => current ? { ...current, reservation_status: "Confirmed" } : current);
        setPaymentMessage("{t("reservation.paymentSuccess")}");
        setPaymentCheckout(null);
      } else if (result.payment_status === "Failed") {
        setPaymentMessage("{t("reservation.paymentFailed")}");
        setPaymentCheckout(null);
      } else {
        throw new Error(t("reservation.paymentNotFinal"));
      }
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "The sandbox result could not be recorded.");
    } finally {
      setPaymentLoading(false);
    }
  }

  async function submitReview() {
    if (!reservation || reviewSubmitting) return;

    setReviewSubmitting(true);
    setReviewError("");

    try {
      const response = await fetch(
        `/api/v1/reviews/reservations/${reservation.id}`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            rating: reviewRating,
            comment: reviewComment,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof result.detail === "string"
            ? result.detail
            : "Your review could not be submitted."
        );
      }

      setExistingReview(result as CustomerReview);
      setReviewComment("");
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Your review could not be submitted."
      );
    } finally {
      setReviewSubmitting(false);
    }
  }

  const pickup = locations.find((location) => location.id === reservation?.pickup_location_id);
  const returned = locations.find((location) => location.id === reservation?.return_location_id);

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">{t("reservation.kicker")}</span>
          <h2>{t("reservation.title")}</h2>
          <p>{t("reservation.intro")}</p>
        </div>

        <div style={{ maxWidth: "900px", margin: "0 auto" }}>
          {loading ? (
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "28px", textAlign: "center" }}>{t("reservation.loading")}</div>
          ) : error ? (
            <div role="alert" style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "24px", color: "#963b32" }}>{error}</div>
          ) : reservation ? (
            <>
              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <span style={{ color: "#718087", fontSize: "12px" }}>{t("reservation.reference")}</span>
                    <h3 style={{ margin: "5px 0 0", color: "#17323b", fontSize: "20px" }}>{reservation.reservation_number}</h3>
                  </div>
                  <span style={{ background: "#edf6f7", color: "#17515c", borderRadius: "20px", padding: "7px 13px", fontSize: "12px", fontWeight: 700 }}>{reservation.reservation_status}</span>
                </div>
              </div>

              {reservation.reservation_status === "Confirmed" && (
                <div role="status" style={{ background: "#edf7f1", border: "1px solid #b9ddc6", borderRadius: "10px", padding: "22px", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: "38px", height: "38px", borderRadius: "50%", background: "#d8eee0", color: "#17633b", fontSize: "23px", fontWeight: 800 }}>✓</span>
                    <div>
                      <strong style={{ display: "block", color: "#17633b", fontSize: "19px" }}>{t("reservation.confirmed")}</strong>
                      <span style={{ color: "#315b43", fontSize: "13px" }}>{t("reservation.keepReference")}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "18px" }}>
                    <button type="button" onClick={() => window.print()} style={{ border: "1px solid #9fc9ad", borderRadius: "7px", background: "#fff", color: "#17633b", padding: "11px 15px", fontWeight: 700, cursor: "pointer" }}>{t("reservation.print")}</button>
                    <a href="/" style={{ display: "inline-block", borderRadius: "7px", background: "#08717d", color: "#fff", padding: "11px 15px", fontWeight: 700, textDecoration: "none" }}>{t("reservation.home")}</a>
                  </div>
                </div>
              )}

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                <h3 style={{ margin: "0 0 16px", color: "#17323b", fontSize: "17px" }}>{t("reservation.history")}</h3>
                {statusHistory.length > 0 ? (
                  <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "14px" }}>
                    {statusHistory.map((entry) => (
                      <li key={entry.id} style={{ borderLeft: "3px solid #087c8b", padding: "2px 0 2px 14px" }}>
                        <strong style={{ display: "block", color: "#263b43", fontSize: "13px" }}>
                          {entry.old_status ? `${entry.old_status} → ${entry.new_status}` : entry.new_status}
                        </strong>
                        <span style={{ display: "block", color: "#718087", fontSize: "12px", marginTop: "4px" }}>{date(entry.created_at, language)}</span>
                        {entry.change_reason && <p style={{ margin: "5px 0 0", color: "#66737b", fontSize: "12px", lineHeight: 1.6 }}>{entry.change_reason}</p>}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p style={{ margin: 0, color: "#66737b", fontSize: "13px" }}>{t("reservation.noHistory")}</p>
                )}
              </div>

              {reservation.reservation_status === "Completed" && (
                <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                  <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "17px" }}>{t("reservation.shareExperience")}</h3>
                  <p style={{ margin: "0 0 16px", color: "#66737b", fontSize: "13px" }}>
                    {t("reservation.howExperience")}
                  </p>

                  {existingReview ? (
                    <div role="status" style={{ background: "#edf6f7", borderRadius: "7px", padding: "14px", color: "#17515c", fontSize: "13px" }}>
                      <strong>
                        {t("reservation.yourReview")} {"★".repeat(existingReview.rating)}
                        {"☆".repeat(5 - existingReview.rating)}
                      </strong>
                      <p style={{ margin: "7px 0", color: "#425b62" }}>
                        {existingReview.comment}
                      </p>
                      <span>
                        {t("reservation.reviewStatus")} <strong>{existingReview.review_status}</strong>
                      </span>
                      {existingReview.review_status === "Pending" && (
                        <p>{t("reservation.pendingApproval")}</p>
                      )}
                      {existingReview.review_status === "Rejected" && (
                        <p>{t("reservation.rejected")}</p>
                      )}
                    </div>
                  ) : (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void submitReview();
                      }}
                      style={{ display: "grid", gap: "12px" }}
                    >
                      <label style={{ color: "#263b43", fontSize: "13px", fontWeight: 700 }}>
                        {t("reservation.rating")}
                        <select
                          value={reviewRating}
                          onChange={(event) => setReviewRating(Number(event.target.value))}
                          style={{ display: "block", marginTop: "7px", padding: "11px", border: "1px solid #cbd7da", borderRadius: "6px" }}
                        >
                          <option value={5}>5 – {t("reservation.excellent")}</option>
                          <option value={4}>4 – {t("reservation.veryGood")}</option>
                          <option value={3}>3 – {t("reservation.good")}</option>
                          <option value={2}>2 – {t("reservation.fair")}</option>
                          <option value={1}>1 – {t("reservation.poor")}</option>
                        </select>
                      </label>

                      <label style={{ color: "#263b43", fontSize: "13px", fontWeight: 700 }}>
                        {t("reservation.review")}
                        <textarea
                          value={reviewComment}
                          onChange={(event) => setReviewComment(event.target.value)}
                          minLength={10}
                          maxLength={2000}
                          required
                          rows={4}
                          placeholder={t("reservation.reviewPlaceholder")}
                          style={{ display: "block", marginTop: "7px", width: "100%", boxSizing: "border-box", padding: "12px", border: "1px solid #cbd7da", borderRadius: "6px", resize: "vertical", font: "inherit" }}
                        />
                      </label>

                      {reviewError && (
                        <p role="alert" style={{ color: "#963b32", fontSize: "13px" }}>{reviewError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={reviewSubmitting || reviewComment.trim().length < 10}
                        style={{ justifySelf: "start", border: 0, borderRadius: "6px", background: "#08717d", color: "#fff", padding: "12px 18px", fontWeight: 700, cursor: "pointer" }}
                      >
                        {reviewSubmitting ? t("reservation.submitting") : t("reservation.submitReview")}
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                <h3 style={{ margin: "0 0 16px", color: "#17323b", fontSize: "17px" }}>{t("reservation.vehicle")}</h3>
                {vehicle ? (
                  <>
                    <strong style={{ color: "#263b43" }}>{vehicle.brand} {vehicle.model} — {vehicle.name}</strong>
                    <div style={{ color: "#66737b", fontSize: "13px", lineHeight: 1.8, marginTop: "8px" }}>
                      {vehicle.year ? `${vehicle.year} · ` : ""}{vehicle.transmission} · {vehicle.fuel_type} · {vehicle.seats} seats · {vehicle.luggage_capacity} bags
                    </div>
                  </>
                ) : <p>{t("reservation.vehicleUnavailable")}</p>}
              </div>

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                <h3 style={{ margin: "0 0 16px", color: "#17323b", fontSize: "17px" }}>{t("reservation.schedule")}</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "18px" }}>
                  <div>
                    <span style={{ display: "block", color: "#718087", fontSize: "12px" }}>{t("reservation.pickup")}</span>
                    <strong style={{ color: "#263b43", fontSize: "13px" }}>{date(reservation.pickup_datetime, language)}</strong>
                    <p style={{ color: "#66737b", fontSize: "13px", margin: "7px 0 0" }}>{pickup ? `${pickup.name}, ${pickup.city}, ${pickup.country}` : t("reservation.pickupUnavailable")}</p>
                  </div>
                  <div>
                    <span style={{ display: "block", color: "#718087", fontSize: "12px" }}>{t("reservation.return")}</span>
                    <strong style={{ color: "#263b43", fontSize: "13px" }}>{date(reservation.return_datetime, language)}</strong>
                    <p style={{ color: "#66737b", fontSize: "13px", margin: "7px 0 0" }}>{returned ? `${returned.name}, ${returned.city}, ${returned.country}` : t("reservation.returnUnavailable")}</p>
                  </div>
                  <div>
                    <span style={{ display: "block", color: "#718087", fontSize: "12px" }}>{t("reservation.duration")}</span>
                    <strong style={{ color: "#263b43", fontSize: "13px" }}>{reservation.rental_days} {t("reservation.days")}</strong>
                  </div>
                </div>
              </div>

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                <h3 style={{ margin: "0 0 16px", color: "#17323b", fontSize: "17px" }}>{t("reservation.priceBreakdown")}</h3>
                {[
                  [t("reservation.dailyRate"), money(reservation.daily_rate, reservation.currency, language)],
                  [t("reservation.base"), money(reservation.base_amount, reservation.currency, language)],
                  [t("reservation.discount"), `− ${money(reservation.discount_amount, reservation.currency, language)}`],
                  [t("reservation.charges"), money(reservation.additional_charges, reservation.currency, language)],
                  [t("reservation.tax"), money(reservation.tax_amount, reservation.currency, language)],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "7px 0", color: "#66737b", fontSize: "13px" }}>
                    <span>{label}</span><span>{value}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", borderTop: "1px solid #e3e9eb", marginTop: "8px", paddingTop: "14px", color: "#17323b", fontWeight: 800 }}>
                  <span>{t("reservation.total")}</span><span>{money(reservation.total_price, reservation.currency, language)}</span>
                </div>
              </div>


              {(reservation.reservation_status === "Pending" || paymentMessage) && (
                <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                  <h3 style={{ margin: "0 0 10px", color: "#17323b", fontSize: "17px" }}>{t("reservation.payment")}</h3>
                  <p style={{ color: "#66737b", fontSize: "13px", lineHeight: 1.7, margin: "0 0 14px" }}>
                    {t("reservation.sandboxInfo")}
                  </p>
                  {paymentError && <p role="alert" style={{ color: "#963b32", fontSize: "13px" }}>{paymentError}</p>}
                  {paymentMessage && <p role="status" style={{ color: "#17633b", fontSize: "13px" }}>{paymentMessage}</p>}
                  {!paymentCheckout ? (
                    <button type="button" onClick={() => void startSandboxCheckout()} disabled={paymentLoading}
                      style={{ border: 0, borderRadius: "6px", background: "#08717d", color: "#fff", padding: "12px 18px", fontWeight: 700, cursor: paymentLoading ? "wait" : "pointer", opacity: paymentLoading ? 0.65 : 1 }}>
                      {paymentLoading ? t("reservation.prepare") : t("reservation.paySandbox")}
                    </button>
                  ) : (
                    <div>
                      <p style={{ color: "#263b43", fontSize: "13px" }}>Sandbox checkout prepared: <strong>{money(paymentCheckout.amount, paymentCheckout.currency, language)}</strong></p>
                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button type="button" onClick={() => void completeSandboxPayment("success")} disabled={paymentLoading}
                          style={{ border: 0, borderRadius: "6px", background: "#17633b", color: "#fff", padding: "11px 16px", fontWeight: 700, cursor: paymentLoading ? "wait" : "pointer" }}>
                          {paymentLoading ? t("reservation.processing") : t("reservation.simSuccess")}
                        </button>
                        <button type="button" onClick={() => void completeSandboxPayment("failure")} disabled={paymentLoading}
                          style={{ border: "1px solid #963b32", borderRadius: "6px", background: "#fff", color: "#963b32", padding: "11px 16px", fontWeight: 700, cursor: paymentLoading ? "wait" : "pointer" }}>
                          {t("reservation.simFailure")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {reservation.special_requests && (
                <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "8px", padding: "22px", marginBottom: "16px" }}>
                  <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "16px" }}>{t("reservation.special")}</h3>
                  <p style={{ margin: 0, color: "#66737b", fontSize: "13px" }}>{reservation.special_requests}</p>
                </div>
              )}
            </>
          ) : null}

          <a href="/my-reservations" style={{ display: "inline-block", marginTop: "8px", color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>{t("reservation.back")}</a>
        </div>
      </section>
    </main>
  );
}


export default function ReservationDetailsPage() {
  return (
    <Suspense fallback={
      <main>
        <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
          <div style={{ maxWidth: "900px", margin: "0 auto", padding: "28px", textAlign: "center" }}>
            Loading reservation details...
          </div>
        </section>
      </main>
    }>
      <ReservationDetailsContent />
    </Suspense>
  );
}
