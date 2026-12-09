"use client";

import { useEffect, useMemo, useState } from "react";

type Customer = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  city: string | null;
  country: string | null;
  created_at: string;
  is_registered: boolean;
  account_created_at: string | null;
};

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCustomers() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/v1/admin/customers", {
          cache: "no-store",
          credentials: "same-origin",
        });

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            throw new Error("Please sign in with an administrator account to view customer records.");
          }
          throw new Error(`Customer records could not be loaded (HTTP ${response.status}).`);
        }

        const data: Customer[] = await response.json();
        if (!cancelled) setCustomers(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Customer records could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCustomers();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter((customer) =>
      [
        customer.first_name,
        customer.last_name,
        customer.email,
        customer.phone,
        customer.city ?? "",
        customer.country ?? "",
      ].some((value) => value.toLowerCase().includes(term)),
    );
  }, [customers, search]);

  const registeredAccounts = customers.filter((customer) => customer.is_registered).length;
  const guestProfiles = customers.length - registeredAccounts;

  return (
    <main style={{ background: "#f5f8f8", minHeight: "75vh", padding: "48px 7% 76px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        <a href="/admin/dashboard" style={{ color: "#087c8b", fontSize: "10px", fontWeight: 800, letterSpacing: ".5px" }}>← BACK TO DASHBOARD</a>
        <div style={{ margin: "22px 0 28px" }}>
          <span className="kicker">ADMINISTRATION</span>
          <h1 style={{ margin: "0 0 8px", color: "#1d2730", fontSize: "clamp(30px, 4vw, 40px)", letterSpacing: "-1px" }}>Customer Records</h1>
          <p style={{ margin: 0, color: "#66737b", fontSize: "12px", lineHeight: 1.7 }}>Registered accounts and guest customer profiles are identified separately.</p>
        </div>

        <section aria-label="Customer overview" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", marginBottom: "25px" }}>
          {[
            ["Registered Accounts", loading ? "—" : registeredAccounts],
            ["Guest Profiles", loading ? "—" : guestProfiles],
            ["Total Customer Records", loading ? "—" : customers.length],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "20px" }}>
              <p style={{ margin: "0 0 12px", color: "#66737b", fontSize: "9px", fontWeight: 800, letterSpacing: ".7px" }}>{String(label).toUpperCase()}</p>
              <p style={{ margin: 0, color: "#17323b", fontSize: "28px", fontWeight: 800 }}>{value}</p>
            </div>
          ))}
        </section>

        {error && <p role="alert" style={{ padding: "14px 16px", background: "#fff1f0", border: "1px solid #f0ceca", color: "#963b32", borderRadius: "4px", fontSize: "12px" }}>{error}</p>}

        <section style={{ background: "#fff", border: "1px solid #e3e9eb", borderRadius: "5px", padding: "22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
            <div>
              <h2 style={{ margin: "0 0 5px", color: "#23323a", fontSize: "17px" }}>Customer Directory</h2>
              <p style={{ margin: 0, color: "#879197", fontSize: "10px" }}>Search all customer records, including guest profiles.</p>
            </div>
            <input
              aria-label="Search customers"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customers"
              style={{ width: "min(100%, 250px)", border: "1px solid #dfe7e9", borderRadius: "3px", padding: "11px 12px", fontSize: "12px" }}
            />
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "720px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f5f8f8" }}>
                  {["CUSTOMER", "EMAIL", "PHONE", "LOCATION", "ACCOUNT TYPE", "DATE ADDED", "DETAILS"].map((heading) => (
                    <th key={heading} style={{ padding: "13px 11px", color: "#718087", fontSize: "8px", letterSpacing: ".7px", fontWeight: 800, borderBottom: "1px solid #e3e9eb" }}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} style={{ padding: "42px 15px", textAlign: "center", color: "#718087", fontSize: "12px" }}>Loading customer records...</td></tr>
                ) : error ? (
                  <tr><td colSpan={7} style={{ padding: "30px 15px", textAlign: "center", color: "#963b32", fontSize: "12px" }}>Customer records could not be loaded. Check the message above.</td></tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "42px 15px", textAlign: "center", borderBottom: "1px solid #e3e9eb" }}>
                      <p style={{ margin: "0 0 7px", color: "#43535b", fontSize: "12px", fontWeight: 700 }}>{customers.length === 0 ? "No customer records found" : "No customers match your search"}</p>
                      <p style={{ margin: 0, color: "#879197", fontSize: "10px", lineHeight: 1.7 }}>{customers.length === 0 ? "Customer profiles will appear here when someone registers or makes a guest reservation." : "Try another name, email address, phone number, or location."}</p>
                    </td>
                  </tr>
                ) : filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#263740", fontSize: "11px", fontWeight: 700 }}>{customer.first_name} {customer.last_name}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#526970", fontSize: "11px" }}>{customer.email}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#526970", fontSize: "11px" }}>{customer.phone}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#526970", fontSize: "11px" }}>{[customer.city, customer.country].filter(Boolean).join(", ") || "—"}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", fontSize: "10px", fontWeight: 700, color: customer.is_registered ? "#087c8b" : "#78633b" }}>{customer.is_registered ? "Registered account" : "Guest profile"}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", color: "#526970", fontSize: "11px" }}>{dateLabel(customer.is_registered && customer.account_created_at ? customer.account_created_at : customer.created_at)}</td>
                    <td style={{ padding: "14px 11px", borderBottom: "1px solid #edf1f2", fontSize: "10px" }}><a href={`/admin/customers/${customer.id}`} style={{ color: "#087c8b", fontWeight: 800, textDecoration: "none" }}>View Details →</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <p style={{ margin: "20px 0 0", color: "#718087", fontSize: "10px", lineHeight: 1.7 }}>Registered accounts have a linked login account. Guest profiles were created from reservations without account registration.</p>
      </div>
    </main>
  );
}
