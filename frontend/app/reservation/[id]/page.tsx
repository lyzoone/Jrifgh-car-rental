import { Suspense } from "react";

export default function ReservationDetailsPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div style={{ padding: "48px 7%" }}>Loading details...</div>}>
      <ReservationDetailsPageContent {...props} />
    </Suspense>
  );
}

type ReservationDetailsPageProps = {
  params: Promise<{ id: string }>;
};

async function ReservationDetailsPageContent({ params }: ReservationDetailsPageProps) {
  const { id } = await params;

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">CUSTOMER AREA</span>
          <h2>Reservation Details</h2>
          <p>Review the details and status of your JRIFGH car rental reservation.</p>
        </div>

        <div style={{ maxWidth: "900px", margin: "0 auto" }}>
          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "24px", marginBottom: "18px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <p style={{ margin: "0 0 6px", color: "#849198", fontSize: "10px", fontWeight: 800, letterSpacing: "0.08em" }}>RESERVATION REFERENCE</p>
                <h3 style={{ margin: 0, color: "#17323b", fontSize: "20px" }}>{id}</h3>
              </div>
              <span style={{ display: "inline-block", padding: "8px 12px", borderRadius: "3px", background: "#fff4df", color: "#946200", fontSize: "11px", fontWeight: 800 }}>
                STATUS WILL APPEAR HERE
              </span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
            <InfoSection title="Vehicle Information">
              <InfoRow label="Vehicle" value="Will be shown after booking" />
              <InfoRow label="Category" value="—" />
              <InfoRow label="Transmission" value="—" />
            </InfoSection>

            <InfoSection title="Pickup Details">
              <InfoRow label="Pickup location" value="—" />
              <InfoRow label="Pickup date" value="—" />
              <InfoRow label="Pickup time" value="—" />
            </InfoSection>

            <InfoSection title="Return Details">
              <InfoRow label="Return location" value="—" />
              <InfoRow label="Return date" value="—" />
              <InfoRow label="Return time" value="—" />
            </InfoSection>

            <InfoSection title="Payment Summary">
              <InfoRow label="Rental total" value="—" />
              <InfoRow label="Payment status" value="—" />
              <InfoRow label="Payment reference" value="—" />
            </InfoSection>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", marginTop: "16px" }}>
            <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "15px" }}>Reservation Support</h3>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>
              If you have a question about this reservation, please contact JRIFGH and include your reservation reference.
            </p>
            <a href="/#contact" style={{ display: "inline-block", marginTop: "14px", color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              Contact JRIFGH →
            </a>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginTop: "20px" }}>
            <a href="/my-reservations" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              ← Back to My Reservations
            </a>
            <a href="/my-account" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              My Account
            </a>
          </div>
        </div>

        <p style={{ maxWidth: "720px", margin: "18px auto 0", fontSize: "12px", lineHeight: 1.7, color: "#66737b", textAlign: "center" }}>
          This is the initial page layout. Reservation information will load securely for the signed-in customer after the FastAPI backend and database are connected.
        </p>
      </section>
    </main>
  );
}

function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
      <h3 style={{ margin: "0 0 16px", color: "#17323b", fontSize: "15px" }}>{title}</h3>
      <div style={{ display: "grid", gap: "13px" }}>{children}</div>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", borderBottom: "1px solid #edf1f2", paddingBottom: "10px" }}>
      <span style={{ color: "#849198", fontSize: "11px" }}>{label}</span>
      <span style={{ color: "#354b53", fontSize: "11px", fontWeight: 700, textAlign: "right" }}>{value}</span>
    </div>
  );
}
