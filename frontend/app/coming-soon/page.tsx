import Link from "next/link";

export const metadata = {
  title: "Coming Soon | JRIFGH Car Rental",
  description: "JRIFGH Car Rental is preparing to welcome you to Morocco.",
  robots: { index: false, follow: false },
};

export default function ComingSoonPage() {
  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      padding: "32px 20px",
      background: "linear-gradient(135deg, #f7faf9 0%, #eaf1f0 100%)",
      color: "#172f35",
      textAlign: "center",
    }}>
      <section style={{ width: "100%", maxWidth: 680 }}>
        <div style={{
          width: 76,
          height: 76,
          margin: "0 auto 28px",
          display: "grid",
          placeItems: "center",
          borderRadius: 24,
          background: "#123f46",
          color: "#d6b66b",
          fontSize: 25,
          fontWeight: 800,
          letterSpacing: 1,
        }}>J</div>
        <p style={{ margin: "0 0 14px", color: "#a17d37", fontSize: 12, fontWeight: 800, letterSpacing: 3 }}>
          JRIFGH · CAR RENTAL
        </p>
        <h1 style={{ margin: "0 0 18px", fontSize: "clamp(38px, 8vw, 64px)", lineHeight: 1.08, fontWeight: 800 }}>
          Coming Soon
        </h1>
        <p style={{ margin: "0 auto", maxWidth: 540, color: "#52666a", fontSize: 18, lineHeight: 1.7 }}>
          We’re getting ready to help you discover Morocco with confidence.
          Our website will be welcoming you soon.
        </p>
        <div style={{ width: 56, height: 3, margin: "34px auto", borderRadius: 4, background: "#c3a15a" }} />
        <p style={{ margin: 0, color: "#718185", fontSize: 13 }}>Rabat · Morocco</p>
        <Link href="/private-access" style={{
          display: "inline-block",
          marginTop: 34,
          color: "#718185",
          fontSize: 12,
          textDecoration: "underline",
          textUnderlineOffset: 4,
        }}>Private access</Link>
      </section>
    </main>
  );
}
