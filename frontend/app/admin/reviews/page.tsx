"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Review = {
  id: string;
  reservation_id: string;
  reservation_number: string;
  customer_name: string;
  vehicle_name: string;
  rating: number;
  comment: string;
  review_status: "Pending" | "Approved" | "Rejected";
  created_at: string;
};

const filters = ["All Reviews", "Pending", "Approved", "Rejected"];

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState("All Reviews");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/admin/reviews", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Please sign in with an administrator account.");
        }
        throw new Error(`Reviews could not be loaded (HTTP ${response.status}).`);
      }
      setReviews(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reviews could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  async function updateStatus(reviewId: string, review_status: "Approved" | "Rejected") {
    setUpdating(reviewId);
    setError("");
    try {
      const response = await fetch(`/api/v1/admin/reviews/${reviewId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review_status }),
      });
      if (!response.ok) {
        throw new Error(`Review could not be updated (HTTP ${response.status}).`);
      }
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review could not be updated.");
    } finally {
      setUpdating(null);
    }
  }

  const counts = {
    total: reviews.length,
    pending: reviews.filter((r) => r.review_status === "Pending").length,
    approved: reviews.filter((r) => r.review_status === "Approved").length,
    rejected: reviews.filter((r) => r.review_status === "Rejected").length,
  };

  const filtered = useMemo(
    () => filter === "All Reviews" ? reviews : reviews.filter((r) => r.review_status === filter),
    [reviews, filter]
  );

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Reviews</h1>
          <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Review customer feedback before it appears on the website.</p>
        </div>

        <section aria-label="Review overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Total Reviews", counts.total],
            ["Pending", counts.pending],
            ["Approved", counts.approved],
            ["Rejected", counts.rejected],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{String(label).toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
            <div>
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Customer Reviews</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>{loading ? "Loading reviews…" : `${filtered.length} review(s) displayed`}</p>
            </div>
            <button type="button" onClick={() => void loadReviews()} style={{ border: "1px solid #dfe7e9", background: "#fff", color: "#087c8b", borderRadius: "3px", padding: "9px 13px", fontSize: "9px", fontWeight: 800, cursor: "pointer" }}>REFRESH</button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
            {filters.map((item) => {
              const active = filter === item;
              return (
                <button key={item} type="button" onClick={() => setFilter(item)} aria-pressed={active}
                  style={{ border: active ? "1px solid #087c8b" : "1px solid #e3e9eb", background: active ? "#eaf5f6" : "#fff", color: active ? "#087c8b" : "#66737b", borderRadius: "3px", padding: "8px 11px", fontSize: "9px", fontWeight: 700, cursor: "pointer" }}>
                  {item}
                </button>
              );
            })}
          </div>

          {error && <p role="alert" style={{ padding: "14px", background: "#fff1f0", color: "#a52b22", borderRadius: "4px", fontSize: "11px" }}>{error}</p>}

          {loading ? (
            <p style={{ padding: "42px 15px", textAlign: "center", color: "#66737b", fontSize: "11px" }}>Loading customer reviews…</p>
          ) : !error && filtered.length === 0 ? (
            <p style={{ padding: "42px 15px", textAlign: "center", color: "#66737b", fontSize: "11px" }}>
              {reviews.length === 0 ? "No customer reviews have been submitted yet." : "No reviews match this status."}
            </p>
          ) : !error && filtered.map((review) => {
            const statusColor = review.review_status === "Approved" ? "#18794e" : review.review_status === "Rejected" ? "#b42318" : "#946200";
            return (
              <article key={review.id} style={{ border: "1px solid #e8edef", borderRadius: "5px", padding: "18px", marginBottom: "13px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <p style={{ margin: "0 0 5px", color: "#23323a", fontSize: "13px", fontWeight: 800 }}>{review.customer_name}</p>
                    <p style={{ margin: 0, color: "#718087", fontSize: "10px" }}>{review.vehicle_name} · Reservation {review.reservation_number}</p>
                  </div>
                  <span style={{ color: statusColor, fontSize: "10px", fontWeight: 800 }}>{review.review_status.toUpperCase()}</span>
                </div>
                <p aria-label={`${review.rating} out of 5 stars`} style={{ margin: "12px 0 8px", color: "#b7791f", fontSize: "16px", letterSpacing: "2px" }}>
                  {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                </p>
                <p style={{ margin: "0 0 12px", color: "#43535b", fontSize: "12px", lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{review.comment}</p>
                <p style={{ margin: "0 0 15px", color: "#879197", fontSize: "9px" }}>Submitted {new Date(review.created_at).toLocaleString()}</p>
                {review.review_status !== "Approved" && (
                  <button type="button" disabled={updating === review.id} onClick={() => void updateStatus(review.id, "Approved")}
                    style={{ border: 0, background: "#087c8b", color: "#fff", borderRadius: "3px", padding: "9px 13px", fontSize: "9px", fontWeight: 800, cursor: updating === review.id ? "wait" : "pointer", opacity: updating === review.id ? .6 : 1, marginRight: "8px" }}>
                    {updating === review.id ? "SAVING…" : "APPROVE"}
                  </button>
                )}
                {review.review_status !== "Rejected" && (
                  <button type="button" disabled={updating === review.id} onClick={() => void updateStatus(review.id, "Rejected")}
                    style={{ border: "1px solid #e3e9eb", background: "#fff", color: "#a52b22", borderRadius: "3px", padding: "9px 13px", fontSize: "9px", fontWeight: 800, cursor: updating === review.id ? "wait" : "pointer", opacity: updating === review.id ? .6 : 1 }}>
                    REJECT
                  </button>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
