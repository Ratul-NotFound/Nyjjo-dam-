import type { Metadata } from "next";
import type * as React from "react";
import { Hind_Siliguri, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ন্যায্যদাম এআই | NajorDam AI — Fair-Price Intelligence",
  description:
    "Voice-powered Bangladeshi agricultural fair-price intelligence and syndicate-buster dashboard.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="bn"
      className={`${hindSiliguri.variable} ${plusJakartaSans.variable}`}
    >
      <body
        className="min-h-screen bg-[#FAF9F6] text-[#141615] antialiased selection:bg-[#0D3B26] selection:text-white"
        style={{
          fontFamily:
            "var(--font-plus-jakarta), var(--font-hind-siliguri), system-ui, sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
