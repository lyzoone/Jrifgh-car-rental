"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type RuleType = "Seasonal" | "Duration Discount" | "Additional Charge";
type AdjustmentType = "Fixed Amount" | "Percentage";

type PricingRule = {
  id: string;
  name: string;
  rule_type: RuleType;
  description: string | null;
  adjustment_type: AdjustmentType;
  adjustment_value: string | number;
  start_date: string | null;
  end_date: string | null;
  minimum_rental_days: number | null;
  maximum_rental_days: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type RuleForm = {
  name: string;
  rule_type: RuleType;
  description: string;
  adjustment_type: AdjustmentType;
  adjustment_value: string;
  start_date: string;
  end_date: string;
  minimum_rental_days: string;
  maximum_rental_days: string;
  is_active: boolean;
};

const emptyForm: RuleForm = {
  name: "",
  rule_type: "Seasonal",
  description: "",
  adjustment_type: "Percentage",
  adjustment_value: "",
  start_date: "",
  end_date: "",
  minimum_rental_days: "",
  maximum_rental_days: "",
  is_active: true,
};

const fieldStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #d8e2e4",
  borderRadius: "4px",
  padding: "11px 12px",
  color: "#263740",
  background: "#fff",
  fontSize: "13px",
};

const labelStyle: React.CSSProperties = {
  display: "grid",
  gap: "6px",
  color: "#43535b",
  fontSize: "11px",
  fontWeight: 700,
};

function toForm(rule: PricingRule): RuleForm {
  return {
    name: rule.name,
    rule_type: rule.rule_type,
    description: rule.description ?? "",
    adjustment_type: rule.adjustment_type,
    adjustment_value: String(rule.adjustment_value),
    start_date: rule.start_date ?? "",
    end_date: rule.end_date ?? "",
    minimum_rental_days: rule.minimum_rental_days == null ? "" : String(rule.minimum_rental_days),
    maximum_rental_days: rule.maximum_rental_days == null ? "" : String(rule.maximum_rental_days),
    is_active: rule.is_active,
  };
}

function formatAdjustment(rule: PricingRule) {
  const value = Number(rule.adjustment_value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return rule.adjustment_type === "Percentage" ? `${value}%` : value;
}

export default function AdminPricingPage() {
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [form, setForm] = useState<RuleForm>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/admin/pricing-rules", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Please sign in with an administrator account to manage pricing.");
        }
        throw new Error(`Could not load pricing rules (HTTP ${response.status}).`);
      }
      setRules(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load pricing rules.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  function updateField<K extends keyof RuleForm>(key: K, value: RuleForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function startEditing(rule: PricingRule) {
    setEditingId(rule.id);
    setForm(toForm(rule));
    setShowForm(true);
    setError("");
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name.trim(),
      rule_type: form.rule_type,
      description: form.description.trim() || null,
      adjustment_type: form.adjustment_type,
      adjustment_value: Number(form.adjustment_value),
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      minimum_rental_days: form.minimum_rental_days ? Number(form.minimum_rental_days) : null,
      maximum_rental_days: form.maximum_rental_days ? Number(form.maximum_rental_days) : null,
      is_active: form.is_active,
    };

    try {
      const response = await fetch(
        editingId ? `/api/v1/admin/pricing-rules/${editingId}` : "/api/v1/admin/pricing-rules",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        const detail = result?.detail;
        const message = Array.isArray(detail)
          ? detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join(" ")
          : typeof detail === "string" ? detail : `Pricing rule could not be saved (HTTP ${response.status}). Check the fields and try again.`;
        throw new Error(message);
      }

      const saved: PricingRule = await response.json();
      if (editingId) {
        setRules((previous) => previous.map((rule) => rule.id === saved.id ? saved : rule));
        setNotice(`${saved.name} was updated.`);
      } else {
        setRules((previous) => [saved, ...previous]);
        setNotice(`${saved.name} was added.`);
      }
      closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pricing rule could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const counts = useMemo(() => ({
    seasonal: rules.filter((rule) => rule.rule_type === "Seasonal").length,
    discounts: rules.filter((rule) => rule.rule_type === "Duration Discount" && rule.is_active).length,
    charges: rules.filter((rule) => rule.rule_type === "Additional Charge").length,
    active: rules.filter((rule) => rule.is_active).length,
  }), [rules]);

  const groups: { type: RuleType; title: string; description: string }[] = [
    { type: "Seasonal", title: "Seasonal pricing", description: "Date-based adjustments for approved busy periods and seasons." },
    { type: "Duration Discount", title: "Rental duration discounts", description: "Adjustments for bookings that meet the specified rental-day range." },
    { type: "Additional Charge", title: "Additional charges", description: "Additional pricing rules recorded separately from vehicle base rates." },
  ];

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "18px", flexWrap: "wrap", margin: "22px 0 28px" }}>
          <div>
            <span className="kicker">ADMINISTRATION</span>
            <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Manage Pricing</h1>
            <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Manage seasonal pricing, rental duration discounts, and additional charges.</p>
          </div>
          <button type="button" onClick={() => { if (showForm) closeForm(); else { setEditingId(null); setForm(emptyForm); setShowForm(true); } setError(""); setNotice(""); }} style={{ border: 0, borderRadius: "3px", padding: "13px 17px", background: "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>
            {showForm ? "CLOSE FORM" : "+ ADD PRICING RULE"}
          </button>
        </div>

        {notice && <p role="status" style={{ padding: "13px 15px", background: "#edf8f1", border: "1px solid #cce8d5", color: "#23633b", borderRadius: "4px", fontSize: "12px" }}>{notice}</p>}
        {error && <p role="alert" style={{ padding: "13px 15px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

        {showForm && (
          <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", marginBottom: "22px" }}>
            <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "18px" }}>{editingId ? "Edit pricing rule" : "Add pricing rule"}</h2>
            <p style={{ margin: "0 0 20px", color: "#78858b", fontSize: "11px", lineHeight: 1.7 }}>This saves a pricing rule record. It does not change booking totals until pricing calculation is connected to these rules.</p>
            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "15px" }}>
                <label style={labelStyle}>Rule name<input required maxLength={150} value={form.name} onChange={(event) => updateField("name", event.target.value)} style={fieldStyle} placeholder="Summer season adjustment" /></label>
                <label style={labelStyle}>Rule type<select value={form.rule_type} onChange={(event) => updateField("rule_type", event.target.value as RuleType)} style={fieldStyle}><option value="Seasonal">Seasonal</option><option value="Duration Discount">Duration Discount</option><option value="Additional Charge">Additional Charge</option></select></label>
                <label style={labelStyle}>Adjustment type<select value={form.adjustment_type} onChange={(event) => updateField("adjustment_type", event.target.value as AdjustmentType)} style={fieldStyle}><option value="Percentage">Percentage</option><option value="Fixed Amount">Fixed Amount</option></select></label>
                <label style={labelStyle}>Adjustment value<input required type="number" min="0" step="0.01" value={form.adjustment_value} onChange={(event) => updateField("adjustment_value", event.target.value)} style={fieldStyle} placeholder="e.g. 10" /></label>
                <label style={labelStyle}>Start date (optional)<input type="date" value={form.start_date} onChange={(event) => updateField("start_date", event.target.value)} style={fieldStyle} /></label>
                <label style={labelStyle}>End date (optional)<input type="date" value={form.end_date} onChange={(event) => updateField("end_date", event.target.value)} style={fieldStyle} /></label>
                <label style={labelStyle}>Minimum rental days (optional)<input type="number" min="1" step="1" value={form.minimum_rental_days} onChange={(event) => updateField("minimum_rental_days", event.target.value)} style={fieldStyle} placeholder="e.g. 7" /></label>
                <label style={labelStyle}>Maximum rental days (optional)<input type="number" min="1" step="1" value={form.maximum_rental_days} onChange={(event) => updateField("maximum_rental_days", event.target.value)} style={fieldStyle} placeholder="No maximum" /></label>
              </div>
              <label style={{ ...labelStyle, marginTop: "16px" }}>Description (optional)<textarea rows={2} value={form.description} onChange={(event) => updateField("description", event.target.value)} style={{ ...fieldStyle, resize: "vertical" }} placeholder="Explain when this rule should apply." /></label>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#43535b", fontSize: "12px", marginTop: "16px" }}><input type="checkbox" checked={form.is_active} onChange={(event) => updateField("is_active", event.target.checked)} /> Rule is active</label>
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap", marginTop: "18px" }}>
                <button type="button" onClick={closeForm} style={{ border: "1px solid #d8e2e4", borderRadius: "3px", padding: "12px 16px", background: "#fff", color: "#52636b", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>CANCEL</button>
                <button type="submit" disabled={saving} style={{ border: 0, borderRadius: "3px", padding: "12px 18px", background: saving ? "#9bb8bc" : "#087c8b", color: "#fff", fontSize: "10px", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "SAVING..." : editingId ? "SAVE CHANGES" : "SAVE PRICING RULE"}</button>
              </div>
            </form>
          </section>
        )}

        <section aria-label="Pricing overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "14px", marginBottom: "22px" }}>
          {[
            ["Seasonal rules", counts.seasonal],
            ["Active discounts", counts.discounts],
            ["Additional charges", counts.charges],
            ["Active rules", counts.active],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "18px" }}>
              <p style={{ margin: "0 0 10px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{String(label).toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "27px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        {groups.map((group) => {
          const groupRules = rules.filter((rule) => rule.rule_type === group.type);
          return (
            <section key={group.type} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px", marginBottom: "16px" }}>
              <div style={{ marginBottom: "17px" }}>
                <h2 style={{ margin: "0 0 6px", color: "#23323a", fontSize: "16px" }}>{group.title}</h2>
                <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>{group.description}</p>
              </div>
              {loading ? <p style={{ color: "#66737b", fontSize: "12px" }}>Loading pricing rules...</p> : groupRules.length === 0 ? (
                <p style={{ padding: "22px 10px", textAlign: "center", color: "#66737b", fontSize: "11px" }}>No {group.title.toLowerCase()} configured.</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", minWidth: "700px", borderCollapse: "collapse", textAlign: "left" }}>
                    <thead><tr style={{ background: "#f5f8f8" }}>{["RULE", "ADJUSTMENT", "DATES", "RENTAL DAYS", "STATUS", "ACTION"].map((heading) => <th key={heading} style={{ padding: "12px 10px", color: "#718087", fontSize: "8px", letterSpacing: ".6px", borderBottom: "1px solid #e3e9eb" }}>{heading}</th>)}</tr></thead>
                    <tbody>{groupRules.map((rule) => (
                      <tr key={rule.id}>
                        <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#263740", fontSize: "11px", fontWeight: 700 }}>{rule.name}{rule.description && <div style={{ marginTop: "4px", color: "#879197", fontSize: "9px", fontWeight: 400 }}>{rule.description}</div>}</td>
                        <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#52636b", fontSize: "10px" }}>{formatAdjustment(rule)} <span style={{ color: "#879197" }}>({rule.adjustment_type})</span></td>
                        <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#52636b", fontSize: "10px" }}>{rule.start_date || "—"} – {rule.end_date || "—"}</td>
                        <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: "#52636b", fontSize: "10px" }}>{rule.minimum_rental_days ?? "—"} – {rule.maximum_rental_days ?? "—"}</td>
                        <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2", color: rule.is_active ? "#23633b" : "#963b32", fontSize: "10px", fontWeight: 700 }}>{rule.is_active ? "Active" : "Inactive"}</td>
                        <td style={{ padding: "13px 10px", borderBottom: "1px solid #edf1f2" }}><button type="button" onClick={() => startEditing(rule)} style={{ border: "1px solid #087c8b", borderRadius: "3px", padding: "8px 11px", background: "#fff", color: "#087c8b", fontSize: "9px", fontWeight: 800, cursor: "pointer" }}>EDIT</button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}

        <section style={{ marginTop: "18px", background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "21px" }}>
          <h2 style={{ margin: "0 0 10px", color: "#23323a", fontSize: "15px" }}>Vehicle base daily rates</h2>
          <p style={{ margin: 0, color: "#66737b", fontSize: "11px", lineHeight: 1.8 }}>Each vehicle's standard daily rental price is managed in Admin → Vehicles → select a vehicle → Edit Vehicle. This page manages the separate pricing rules listed above.</p>
          <a href="/admin/vehicles" style={{ display: "inline-block", marginTop: "12px", color: "#087c8b", fontSize: "10px", fontWeight: 800 }}>MANAGE VEHICLE RATES →</a>
        </section>

        <p style={{ margin: "18px 0 0", color: "#78858b", fontSize: "10px", lineHeight: 1.7 }}>Pricing rules are saved in PostgreSQL. Their effect on customer booking totals must be connected and verified separately before they are used to charge customers.</p>
      </div>
    </main>
  );
}
