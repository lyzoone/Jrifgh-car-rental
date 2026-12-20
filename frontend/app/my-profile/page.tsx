"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLanguage } from "../components/LanguageProvider";

type CustomerProfile = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
};

const emptyProfile: CustomerProfile = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  date_of_birth: null,
  address: "",
  city: "",
  country: "",
};

export default function MyProfilePage() {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<CustomerProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/v1/customers/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.detail || t("profile.loadError"));
        }

        setProfile({
          first_name: data.first_name ?? "",
          last_name: data.last_name ?? "",
          email: data.email ?? "",
          phone: data.phone ?? "",
          date_of_birth: data.date_of_birth ?? null,
          address: data.address ?? "",
          city: data.city ?? "",
          country: data.country ?? "",
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : t("profile.loadError"));
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  function updateField(field: keyof CustomerProfile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
    setMessage("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      ...profile,
      date_of_birth: profile.date_of_birth || null,
      address: profile.address || null,
      city: profile.city || null,
      country: profile.country || null,
    };

    try {
      const response = await fetch("/api/v1/customers/me", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || t("profile.saveError"));
      }

      setProfile({
        first_name: data.first_name ?? "",
        last_name: data.last_name ?? "",
        email: data.email ?? "",
        phone: data.phone ?? "",
        date_of_birth: data.date_of_birth ?? null,
        address: data.address ?? "",
        city: data.city ?? "",
        country: data.country ?? "",
      });
      setMessage(t("profile.saved"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("profile.saveError"));
    } finally {
      setSaving(false);
    }
  }

  const fieldStyle = {
    width: "100%",
    padding: "12px",
    border: "1px solid #dce5e7",
    borderRadius: "3px",
    background: "#fff",
    color: "#354b53",
    fontSize: "13px",
  };

  return (
    <main>
      <section className="section" style={{ background: "#f7f9f9", minHeight: "620px" }}>
        <div className="section-heading">
          <span className="kicker">{t("profile.kicker")}</span>
          <h2>{t("profile.title")}</h2>
          <p>{t("profile.intro")}</p>
        </div>

        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <form onSubmit={saveProfile} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "28px" }}>
            <h3 style={{ margin: "0 0 8px", color: "#17323b", fontSize: "17px" }}>{t("profile.personal")}</h3>
            <p style={{ margin: "0 0 22px", color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>
              {t("profile.secure")}
            </p>

            {loading ? (
              <p style={{ color: "#66737b", fontSize: "13px" }}>{t("profile.loading")}</p>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
                  <ProfileField label={t("profile.first")} value={profile.first_name} onChange={(value) => updateField("first_name", value)} style={fieldStyle} required />
                  <ProfileField label={t("profile.last")} value={profile.last_name} onChange={(value) => updateField("last_name", value)} style={fieldStyle} required />
                  <ProfileField label={t("profile.email")} type="email" value={profile.email} onChange={(value) => updateField("email", value)} style={fieldStyle} required />
                  <ProfileField label={t("profile.phone")} value={profile.phone} onChange={(value) => updateField("phone", value)} style={fieldStyle} required />
                  <ProfileField label={t("profile.dob")} type="date" value={profile.date_of_birth ?? ""} onChange={(value) => updateField("date_of_birth", value)} style={fieldStyle} />
                  <ProfileField label={t("profile.city")} value={profile.city ?? ""} onChange={(value) => updateField("city", value)} style={fieldStyle} />
                  <ProfileField label={t("profile.country")} value={profile.country ?? ""} onChange={(value) => updateField("country", value)} style={fieldStyle} />
                  <ProfileField label={t("profile.address")} value={profile.address ?? ""} onChange={(value) => updateField("address", value)} style={fieldStyle} />
                </div>

                {error && <p role="alert" style={{ margin: "18px 0 0", color: "#b42318", fontSize: "12px" }}>{error}</p>}
                {message && <p role="status" style={{ margin: "18px 0 0", color: "#167447", fontSize: "12px" }}>{message}</p>}

                <button type="submit" disabled={saving} style={{ width: "100%", marginTop: "24px", padding: "13px", border: 0, borderRadius: "3px", background: "#087c8b", color: "#fff", fontWeight: 800, fontSize: "12px", opacity: saving ? 0.65 : 1, cursor: saving ? "wait" : "pointer" }}>
                  {saving ? t("profile.saving") : t("profile.save")}
                </button>
              </>
            )}
            {!loading && !error && null}
          </form>

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginTop: "20px" }}>
            <a href="/my-account" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              {t("profile.back")}
            </a>
            <a href="/my-reservations" style={{ color: "#087c8b", fontWeight: 800, fontSize: "12px", textDecoration: "none" }}>
              {t("profile.reservations")}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

function ProfileField({
  label,
  value,
  onChange,
  style,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  style: React.CSSProperties;
  type?: string;
  required?: boolean;
}) {
  return (
    <label style={{ display: "grid", gap: "8px", color: "#354b53", fontSize: "11px", fontWeight: 700 }}>
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        style={style}
      />
    </label>
  );
}
