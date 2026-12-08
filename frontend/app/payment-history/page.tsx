"use client";

import { useEffect, useMemo, useState } from "react";

type Payment = {
  id: string;
  reservation_id: string;
  amount: string | number;
  currency: string;
  payment_method: string;
  payment_provider: string;
  transaction_reference: string | null;
  payment_status: string;
  paid_at: string | null;
  created_at: string;
};

type Refund = {
  id: string;
  payment_id: string;
  amount: string | number;
  currency: string;
  refund_reason: string | null;
  refund_reference: string | null;
  refund_status: string;
  processed_at: string | null;
  created_at: string;
};

type Reservation = {
  id: string;
  reservation_number: string;
  reservation_status: string;
};

function money(value: string | number, currency: string) {
  return `${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))} ${currency}`;
}

function date(value: string | null) {
  if (!value) return "Not available";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(parsed);
}

function Status({ value }: { value: string }) {
  const successful = ["Paid", "Succeeded"].includes(value);
  const failed = value === "Failed";
  return (
    <span style={{
      display: "inline-block",
      borderRadius: "20px",
      padding: "5px 10px",
      background: successful ? "#eaf5ef" : failed ? "#fbefed" : "#edf4f5",
      color: successful ? "#276344" : failed ? "#963b32" : "#245965",
      fontSize: "11px",
      fontWeight: 800,
    }}>{value}</span>
  );
}

function SummaryCard({ title, value, description }: { title: string; value: string | number; description: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
      <h3 style={{ margin: "0 0 9px", color: "#667780", fontSize: "13px" }}>{title}</h3>
      <strong style={{ display: "block", color: "#17323b", fontSize: "25px", marginBottom: "7px" }}>{value}</strong>
      <p style={{ margin: 0, color: "#718087", fontSize: "12px", lineHeight: 1.6 }}>{description}</p>
    </div>
  );
}

export default function PaymentHistoryPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      try {
        const [paymentResponse, refundResponse, reservationResponse] = await Promise.all([
          fetch("/api/v1/customers/me/payments", { credentials: "same-origin", cache: "no-store" }),
          fetch("/api/v1/customers/me/refunds", { credentials: "same-origin", cache: "no-store" }),
          fetch("/api/v1/reservations/me", { credentials: "same-origin", cache: "no-store" }),
        ]);
        const [paymentData, refundData, reservationData] = await Promise.all([
          paymentResponse.json().catch(() => ({})),
          refundResponse.json().catch(() => ({})),
          reservationResponse.json().catch(() => ({})),
        ]);

        if ([paymentResponse, refundResponse, reservationResponse].some((response) => response.status === 401)) {
          throw new Error("Please sign in to view your payment history.");
        }
        if (!paymentResponse.ok || !refundResponse.ok || !reservationResponse.ok) {
          const failedData = !paymentResponse.ok ? paymentData : !refundResponse.ok ? refundData : reservationData;
          throw new Error(typeof failedData.detail === "string" ? failedData.detail : "Your payment history could not be loaded.");
        }
        if (!Array.isArray(paymentData) || !Array.isArray(refundData) || !Array.isArray(reservationData)) {
          throw new Error("The payment history response was not in the expected format.");
        }

        if (active) {
          setPayments(paymentData);
          setRefunds(refundData);
          setReservations(reservationData);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Your payment history could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadHistory();
    return () => { active = false; };
  }, []);

  const reservationNumbers = useMemo(
    () => new Map(reservations.map((reservation) => [reservation.id, reservation.reservation_number])),
    [reservations]
  );

  const paidTotal = payments
    .filter((payment) => ["Paid", "Partially Paid", "Partially Refunded", "Refunded"].includes(payment.payment_status))
    .reduce((total, payment) => total + Number(payment.amount), 0);
  const pendingCount = payments.filter((payment) => payment.payment_status === "Pending").length;
  const successfulRefunds = refunds.filter((refund) => refund.refund_status === "Succeeded");
  const refundedTotal = successfulRefunds.reduce((total, refund) => total + Number(refund.amount), 0);

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">CUSTOMER AREA</span>
          <h2>Payment History</h2>
          <p>Review payments and refunds associated with your JRIFGH reservations.</p>
        </div>

        <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
          {loading ? (
            <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px", textAlign: "center", color: "#66737b" }}>
              Loading your payment history...
            </div>
          ) : error ? (
            <div role="alert" style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px", textAlign: "center" }}>
              <p style={{ color: "#963b32", margin: "0 0 16px", fontSize: "13px" }}>{error}</p>
              <a href="/sign-in" className="primary-btn" style={{ display: "inline-block" }}>Sign In</a>
            </div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "20px" }}>
                <SummaryCard title="Payments Recorded" value={payments.length} description="All payment attempts linked to your account." />
                <SummaryCard title="Paid Amount" value={money(paidTotal, payments.find((payment) => payment.currency)?.currency ?? "MAD")} description="Total of successful payment records." />
                <SummaryCard title="Pending Payments" value={pendingCount} description="Payments awaiting a provider result." />
                <SummaryCard title="Successful Refunds" value={money(refundedTotal, refunds.find((refund) => refund.currency)?.currency ?? "MAD")} description={`${successfulRefunds.length} completed refund(s).`} />
              </div>

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginBottom: "18px" }}>
                <h3 style={{ margin: "0 0 6px", color: "#17323b", fontSize: "17px" }}>Payment Transactions</h3>
                <p style={{ margin: "0 0 18px", color: "#718087", fontSize: "12px" }}>Payment attempts are shown with their recorded status.</p>
                {payments.length === 0 ? (
                  <div style={{ border: "1px dashed #d5e0e3", borderRadius: "4px", padding: "28px 18px", textAlign: "center" }}>
                    <h4 style={{ margin: "0 0 7px", color: "#354b53", fontSize: "14px" }}>No payments recorded</h4>
                    <p style={{ margin: 0, color: "#849198", fontSize: "12px" }}>Payments will appear here when a checkout is created.</p>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {payments.map((payment) => (
                      <div key={payment.id} style={{ border: "1px solid #edf0f1", borderRadius: "5px", padding: "15px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                        <div>
                          <strong style={{ display: "block", color: "#17323b", fontSize: "13px" }}>{reservationNumbers.get(payment.reservation_id) ?? "Reservation"}</strong>
                          <span style={{ display: "block", marginTop: "5px", color: "#718087", fontSize: "12px" }}>{date(payment.paid_at ?? payment.created_at)} · {payment.payment_method} · {payment.payment_provider}</span>
                          {payment.transaction_reference && <span style={{ display: "block", marginTop: "4px", color: "#849198", fontSize: "11px" }}>Reference: {payment.transaction_reference}</span>}
                          <a href={`/my-reservations/${payment.reservation_id}`} style={{ display: "inline-block", marginTop: "7px", color: "#087c8b", fontWeight: 800, fontSize: "11px", textDecoration: "none" }}>View reservation →</a>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <strong style={{ display: "block", color: "#263b43", fontSize: "13px", marginBottom: "7px" }}>{money(payment.amount, payment.currency)}</strong>
                          <Status value={payment.payment_status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px" }}>
                <h3 style={{ margin: "0 0 6px", color: "#17323b", fontSize: "17px" }}>Refund History</h3>
                <p style={{ margin: "0 0 18px", color: "#718087", fontSize: "12px" }}>Refund requests and their processing status.</p>
                {refunds.length === 0 ? (
                  <div style={{ border: "1px dashed #d5e0e3", borderRadius: "4px", padding: "25px 18px", textAlign: "center" }}>
                    <h4 style={{ margin: "0 0 7px", color: "#354b53", fontSize: "14px" }}>No refunds recorded</h4>
                    <p style={{ margin: 0, color: "#849198", fontSize: "12px" }}>Any refunds related to your payments will appear here.</p>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {refunds.map((refund) => (
                      <div key={refund.id} style={{ border: "1px solid #edf0f1", borderRadius: "5px", padding: "15px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                        <div>
                          <strong style={{ display: "block", color: "#17323b", fontSize: "13px" }}>Refund · {date(refund.processed_at ?? refund.created_at)}</strong>
                          <span style={{ display: "block", marginTop: "5px", color: "#718087", fontSize: "12px" }}>{refund.refund_reason ?? "No reason provided"}</span>
                          {refund.refund_reference && <span style={{ display: "block", marginTop: "4px", color: "#849198", fontSize: "11px" }}>Reference: {refund.refund_reference}</span>}
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <strong style={{ display: "block", color: "#263b43", fontSize: "13px", marginBottom: "7px" }}>{money(refund.amount, refund.currency)}</strong>
                          <Status value={refund.refund_status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginTop: "20px" }}>
            <a href="/my-account" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>← Back to My Account</a>
            <a href="/my-reservations" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>My Reservations →</a>
          </div>
        </div>
      </section>
    </main>
  );
}
