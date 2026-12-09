"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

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
  updated_at: string;
};
type Reservation = { id: string; reservation_number: string; customer_id: string };
type Customer = { id: string; first_name: string; last_name: string; email: string; phone?: string | null };
type Refund = { id: string; payment_id: string; amount: string | number; currency: string; refund_reason: string | null; refund_reference: string | null; refund_status: string; processed_at: string | null; created_at: string };

const money = (value: string | number, currency: string) =>
  `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;
const dateTime = (value: string | null | undefined) => value ? new Date(value).toLocaleString() : "—";

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: "14px 0", borderBottom: "1px solid #edf1f2" }}>
      <p style={{ margin: "0 0 5px", color: "#879197", fontSize: "9px", fontWeight: 800, letterSpacing: ".6px" }}>{label.toUpperCase()}</p>
      <p style={{ margin: 0, color: "#263740", fontSize: "13px", overflowWrap: "anywhere" }}>{value || "—"}</p>
    </div>
  );
}

function AdminPaymentDetailsContent() {
  const params = useParams<{ id: string }>();
  const paymentId = params.id;
  const [payment, setPayment] = useState<Payment | null>(null);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [refundReason, setRefundReason] = useState("");
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundMessage, setRefundMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadDetails() {
      setLoading(true);
      setError("");
      try {
        const [paymentResponse, reservationsResponse, customersResponse, refundsResponse] = await Promise.all([
          fetch(`/api/v1/admin/payments/${paymentId}`, { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/v1/admin/reservations", { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/v1/admin/customers", { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/v1/admin/refunds", { cache: "no-store", credentials: "same-origin" }),
        ]);
        const failed = [paymentResponse, reservationsResponse, customersResponse, refundsResponse].find((response) => !response.ok);
        if (failed) {
          if (failed.status === 401 || failed.status === 403) throw new Error("Please sign in with an administrator account to view payment details.");
          if (paymentResponse.status === 404) throw new Error("Payment record not found.");
          throw new Error(`Payment details could not be loaded (HTTP ${failed.status}).`);
        }
        const [paymentData, reservationData, customerData, refundData] = await Promise.all([
          paymentResponse.json(), reservationsResponse.json(), customersResponse.json(), refundsResponse.json(),
        ]);
        const relatedReservation = reservationData.find((item: Reservation) => item.id === paymentData.reservation_id) ?? null;
        const relatedCustomer = relatedReservation
          ? customerData.find((item: Customer) => item.id === relatedReservation.customer_id) ?? null
          : null;
        if (!cancelled) {
          setPayment(paymentData);
          setReservation(relatedReservation);
          setCustomer(relatedCustomer);
          setRefunds(refundData.filter((item: Refund) => item.payment_id === paymentData.id));
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Payment details could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (paymentId) void loadDetails();
    return () => { cancelled = true; };
  }, [paymentId]);

  async function issueSandboxRefund() {
    if (!payment || refundBusy) return;
    const confirmed = window.confirm(
      `Issue a FULL sandbox refund of ${money(payment.amount, payment.currency)}? This cannot be undone.`
    );
    if (!confirmed) return;

    setRefundBusy(true);
    setRefundMessage("");
    try {
      const response = await fetch("/api/v1/admin/refunds", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_id: payment.id,
          refund_reason: refundReason.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || `Refund could not be processed (HTTP ${response.status}).`);
      }
      setRefunds((current) => [...current, data]);
      setPayment((current) => current ? { ...current, payment_status: "Refunded" } : current);
      setRefundMessage("Full sandbox refund recorded successfully.");
      setRefundReason("");
    } catch (err) {
      setRefundMessage(err instanceof Error ? err.message : "Refund could not be processed.");
    } finally {
      setRefundBusy(false);
    }
  }

  const statusColor = payment?.payment_status === "Paid" ? "#18794e"
    : payment?.payment_status === "Failed" ? "#b42318"
    : payment?.payment_status === "Refunded" ? "#6941c6" : "#946200";

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <Link href="/admin/payments" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px", textDecoration: "none" }}>← BACK TO PAYMENTS</Link>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Payment Details</h1>
          <p style={{ margin: 0, color: "#66737b", fontSize: "12px" }}>Review the payment record and its related reservation.</p>
        </div>

        {loading && <section style={{ background: "#fff", padding: "28px", border: "1px solid #e3e9eb", borderRadius: "5px", color: "#66737b", fontSize: "12px" }}>Loading payment details…</section>}
        {error && <p role="alert" style={{ padding: "14px", background: "#fff1f0", color: "#a52b22", borderRadius: "4px", fontSize: "11px" }}>{error}</p>}

        {!loading && !error && payment && (
          <>
            <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginBottom: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", flexWrap: "wrap", marginBottom: "12px" }}>
                <div>
                  <p style={{ margin: "0 0 6px", color: "#879197", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>PAYMENT REFERENCE</p>
                  <p style={{ margin: 0, color: "#17323b", fontSize: "15px", fontWeight: 800, overflowWrap: "anywhere" }}>{payment.id}</p>
                </div>
                <span style={{ color: statusColor, background: "#f5f8f8", borderRadius: "3px", padding: "8px 11px", fontSize: "10px", fontWeight: 800 }}>{payment.payment_status.toUpperCase()}</span>
              </div>
              <p style={{ margin: "18px 0 4px", color: "#879197", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>PAYMENT AMOUNT</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "32px", fontWeight: 800 }}>{money(payment.amount, payment.currency)}</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", columnGap: "30px", marginTop: "20px" }}>
                <DetailRow label="Payment method" value={payment.payment_method} />
                <DetailRow label="Payment provider" value={payment.payment_provider} />
                <DetailRow label="Transaction reference" value={payment.transaction_reference ?? "Not provided"} />
                <DetailRow label="Payment date" value={dateTime(payment.paid_at)} />
                <DetailRow label="Record created" value={dateTime(payment.created_at)} />
                <DetailRow label="Last updated" value={dateTime(payment.updated_at)} />
              </div>
            </section>

            <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginBottom: "16px" }}>
              <h2 style={{ margin: "0 0 8px", color: "#23323a", fontSize: "16px" }}>Related Reservation</h2>
              <DetailRow label="Reservation reference" value={reservation?.reservation_number ?? payment.reservation_id} />
              <DetailRow label="Reservation ID" value={payment.reservation_id} />
            </section>

            <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px" }}>
              <h2 style={{ margin: "0 0 8px", color: "#23323a", fontSize: "16px" }}>Customer Information</h2>
              <DetailRow label="Customer name" value={customer ? `${customer.first_name} ${customer.last_name}` : "Customer details unavailable"} />
              <DetailRow label="Email" value={customer?.email ?? "—"} />
              <DetailRow label="Phone" value={customer?.phone ?? "—"} />
            </section>

            {refunds.length > 0 && (
              <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginTop: "16px" }}>
                <h2 style={{ margin: "0 0 8px", color: "#23323a", fontSize: "16px" }}>Refund History</h2>
                {refunds.map((refund) => (
                  <div key={refund.id} style={{ padding: "13px 0", borderBottom: "1px solid #edf1f2" }}>
                    <p style={{ margin: "0 0 5px", color: "#18794e", fontSize: "11px", fontWeight: 800 }}>{refund.refund_status} · {money(refund.amount, refund.currency)}</p>
                    <p style={{ margin: "0 0 4px", color: "#66737b", fontSize: "10px" }}>Reference: {refund.refund_reference ?? "—"}</p>
                    <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>{refund.refund_reason || "No reason provided"} · {dateTime(refund.processed_at)}</p>
                  </div>
                ))}
              </section>
            )}

            {payment.payment_status === "Paid" && payment.payment_provider === "Sandbox" && (
              <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginTop: "16px" }}>
                <h2 style={{ margin: "0 0 8px", color: "#23323a", fontSize: "16px" }}>Issue Full Sandbox Refund</h2>
                <p style={{ margin: "0 0 14px", color: "#66737b", fontSize: "11px", lineHeight: 1.7 }}>
                  This refunds the full payment amount in the local sandbox records only. No real payment provider or bank is contacted. The reservation status is managed separately.
                </p>
                <label htmlFor="refund-reason" style={{ display: "block", marginBottom: "6px", color: "#66737b", fontSize: "10px", fontWeight: 700 }}>Refund reason (optional)</label>
                <textarea id="refund-reason" value={refundReason} onChange={(event) => setRefundReason(event.target.value)} rows={3} maxLength={500}
                  placeholder="Enter the reason for this refund"
                  style={{ display: "block", width: "100%", boxSizing: "border-box", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px", fontSize: "11px", marginBottom: "12px" }} />
                <button type="button" onClick={issueSandboxRefund} disabled={refundBusy}
                  style={{ border: 0, borderRadius: "3px", padding: "12px 16px", background: refundBusy ? "#9bb9bd" : "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: refundBusy ? "wait" : "pointer" }}>
                  {refundBusy ? "PROCESSING…" : `REFUND FULL AMOUNT · ${money(payment.amount, payment.currency)}`}
                </button>
                {refundMessage && <p role="status" style={{ margin: "12px 0 0", color: refundMessage.includes("successfully") ? "#18794e" : "#a52b22", fontSize: "11px" }}>{refundMessage}</p>}
              </section>
            )}

            <p style={{ margin: "16px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
              Sandbox refunds only update local test records. Live-provider refunds are not enabled. No card numbers or security codes are stored.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

export default function AdminPaymentDetailsPage() {
  return (
    <Suspense fallback={<main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7%", color: "#66737b" }}>Loading payment details…</main>}>
      <AdminPaymentDetailsContent />
    </Suspense>
  );
}
