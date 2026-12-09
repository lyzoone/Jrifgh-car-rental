"use client";

import { useEffect, useState } from "react";

export default function GuestReviewPage() {
  const [token, setToken] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const reviewToken = new URLSearchParams(
      window.location.hash.slice(1)
    ).get("token");

    window.history.replaceState(null, "", window.location.pathname);

    if (reviewToken) {
      setToken(reviewToken);
    } else {
      setError("This review link is missing or invalid.");
    }
  }, []);

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/v1/reviews/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ token, rating, comment }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          data?.detail || "Unable to submit your review. The link may have expired or already been used."
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        {submitted ? (
          <div className="py-8 text-center">
            <h1 className="text-2xl font-semibold text-slate-900">
              Thank you for your review!
            </h1>
            <p className="mt-3 text-slate-600">
              Your review has been submitted and will appear on our website
              after it has been approved.
            </p>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-semibold text-slate-900">
              Share Your Experience
            </h1>
            <p className="mt-2 text-slate-600">
              Thank you for choosing JRIFGH Car Rental. We would love to hear
              about your experience.
            </p>

            <form onSubmit={submitReview} className="mt-8 space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Your rating
                </label>
                <div className="mt-3 flex gap-2" role="group" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} star${value === 1 ? "" : "s"}`}
                      aria-pressed={rating === value}
                      className={`text-3xl ${
                        value <= rating ? "text-amber-400" : "text-slate-300"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="comment"
                  className="block text-sm font-medium text-slate-700"
                >
                  Your comments
                </label>
                <textarea
                  id="comment"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  rows={5}
                  maxLength={2000}
                  required
                  placeholder="Tell us how your rental experience went..."
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!token || loading}
                className="w-full rounded-lg bg-teal-700 px-5 py-3 font-medium text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Submitting..." : "Submit Review"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
