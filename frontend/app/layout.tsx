import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "./components/Header";
import Footer from "./components/Footer";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "JRIFGH Car Rental | Discover Morocco in Comfort",
  description: "Find the right rental car for your journey in Morocco. Choose airport delivery or office collection and explore at your own pace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <Suspense fallback={<div style={{ minHeight: 72 }} />}>\n          <Header />\n        </Suspense>
        {children}
        <Footer />
      </body>
    </html>
  );
}
