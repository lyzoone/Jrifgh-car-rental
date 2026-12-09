"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Account = {
  user_id: string;
  email: string;
  role: "Customer" | "Admin";
};

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [account, setAccount] = useState<Account | null>(null);
  const [checked, setChecked] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    setChecked(false);

    async function loadAccount() {
      try {
        const response = await fetch("/api/v1/auth/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        if (!response.ok) {
          if (active) setAccount(null);
          return;
        }

        const result = (await response.json()) as Account;
        if (active) setAccount(result);
      } catch {
        if (active) setAccount(null);
      } finally {
        if (active) setChecked(true);
      }
    }

    loadAccount();
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const response = await fetch("/api/v1/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Sign out could not be completed. Please try again.");
      }

      setAccount(null);
      router.replace("/sign-in");
      router.refresh();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Sign out failed.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="topbar">
      <a className="logo" href="/">
        <span className="logo-symbol">J</span>
        <span>
          JRIFGH
          <small>CAR RENTAL</small>
        </span>
      </a>

      <nav aria-label="Main navigation">
        <a href="/">Home</a>
        <a href="/how-it-works">How It Works</a>
        <a href="/our-fleet">Our Fleet</a>
        <a href="/#why">Why Choose Us</a>
        <a href="/#reviews">Testimonials</a>
      </nav>

      {checked && (
        account ? (
          <>
            {account.role === "Admin" ? (
              <>
                <a className="login-link" href="/admin/dashboard">Admin Dashboard</a>
                <a className="login-link" href="/admin/reviews">Reviews</a>
              </>
            ) : (
              <a className="login-link" href="/my-account">My Account</a>
            )}
            <button
              type="button"
              className="login-link"
              onClick={handleSignOut}
              disabled={signingOut}
              style={{ background: "none", border: 0, cursor: signingOut ? "wait" : "pointer", font: "inherit", opacity: signingOut ? 0.6 : 1 }}
            >
              {signingOut ? "Signing Out..." : "Sign Out"}
            </button>
          </>
        ) : (
          <a className="login-link" href="/sign-in">Sign In</a>
        )
      )}
      <a className="nav-button" href="/booking">Book Now</a>
    </header>
  );
}
