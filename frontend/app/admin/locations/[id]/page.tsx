import { Suspense } from "react";

type AdminLocationDetailsPageProps = {
  params: Promise<{ id: string }>;
};

const detailGroups = [
  {
    title: "Location information",
    fields: ["Location name", "Location type", "City", "Country"],
  },
  {
    title: "Address and handover",
    fields: ["Street address", "Map coordinates", "Airport terminal / meeting point", "Customer instructions"],
  },
  {
    title: "Service availability",
    fields: ["Pickup available", "Return available", "Operating hours", "Location status"],
  },
];

async function LocationReference({ params }: AdminLocationDetailsPageProps) {
  const { id } = await params;
  return (
    <span style={{ background: "#e8f3f4", color: "#087c8b", padding: "10px 13px", borderRadius: "3px", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>
      LOCATION ID: {id}
    </span>
  );
}

export default function AdminLocationDetailsPage({ params }: AdminLocationDetailsPageProps) {
  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <a href="/admin/locations" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO LOCATIONS</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">LOCATION MANAGEMENT</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Location Details</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Review the location record and its pickup and return settings.</p>
          </div>
          <Suspense fallback={<span>Loading location ID...</span>}><LocationReference params={params} /></Suspense>
        </div>

        <section style={{ display: "grid", gap: "16px" }}>
          {detailGroups.map((group) => (
            <div key={group.title} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
              <h2 style={{ margin: "0 0 18px", color: "#23323a", fontSize: "16px" }}>{group.title}</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
                {group.fields.map((field) => (
                  <div key={field} style={{ borderBottom: "1px solid #edf0f1", paddingBottom: "12px" }}>
                    <p style={{ margin: "0 0 7px", color: "#718087", fontSize: "9px", fontWeight: 800, letterSpacing: ".6px" }}>{field.toUpperCase()}</p>
                    <p style={{ margin: 0, color: "#879197", fontSize: "11px" }}>Will be available when location records are connected</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "18px" }}>
          <button type="button" disabled style={{ border: 0, borderRadius: "3px", padding: "12px 17px", background: "#a9c5c9", color: "#fff", fontSize: "9px", fontWeight: 800, cursor: "not-allowed" }}>EDIT LOCATION</button>
          <button type="button" disabled style={{ border: "1px solid #d9e2e4", borderRadius: "3px", padding: "12px 17px", background: "#fff", color: "#879197", fontSize: "9px", fontWeight: 800, cursor: "not-allowed" }}>CHANGE STATUS</button>
        </section>

        <p style={{ margin: "20px 0 0", padding: "14px 16px", background: "#fff8e9", border: "1px solid #f0e3c4", borderRadius: "4px", color: "#78633b", fontSize: "10px", lineHeight: 1.7 }}>
          This is the location details layout only. Real location records, editing, status changes, and map integration will be connected through the FastAPI backend and PostgreSQL database. No business address or airport handover point has been assumed.
        </p>
      </div>
    </main>
  );
}
