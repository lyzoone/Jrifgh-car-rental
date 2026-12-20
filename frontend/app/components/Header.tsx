"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage, type Language } from "./LanguageProvider";

type Account = {
  user_id: string;
  email: string;
  role: "Customer" | "Admin";
};

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { language, setLanguage, t } = useLanguage();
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
        <a href="/">{t("nav.home")}</a>
        <a href="/how-it-works">{t("nav.howItWorks")}</a>
        <a href="/our-fleet">{t("nav.fleet")}</a>
        <a href="/#why">{t("nav.whyUs")}</a>
        <a href="/#reviews">{t("nav.testimonials")}</a>
      </nav>

      {checked && (
        account ? (
          <>
            {account.role === "Admin" ? (
              <>
                <a className="login-link" href="/admin/dashboard">{t("nav.admin")}</a>
                <a className="login-link" href="/admin/reviews">{t("nav.reviews")}</a>
              </>
            ) : (
              <a className="login-link" href="/my-account">{t("nav.account")}</a>
            )}
            <button
              type="button"
              className="login-link"
              onClick={handleSignOut}
              disabled={signingOut}
              style={{ background: "none", border: 0, cursor: signingOut ? "wait" : "pointer", font: "inherit", opacity: signingOut ? 0.6 : 1 }}
            >
              {signingOut ? t("nav.signingOut") : t("nav.signOut")}
            </button>
          </>
        ) : (
          <a className="login-link" href="/sign-in">{t("nav.signIn")}</a>
        )
      )}

      <label className="language-picker">
        <span className="sr-only">{t("language.label")}</span>
        <select
          aria-label={t("language.label")}
          value={language}
          onChange={(event) => setLanguage(event.target.value as Language)}
        >
          <option value="en">English</option>
          <option value="fr">Français</option>
          <option value="ar">العربية</option>
        </select>
      </label>
      <a className="nav-button" href="/booking">{t("nav.book")}</a>
    </header>
  );
}
