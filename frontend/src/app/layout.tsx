
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import Sidebar from "@/components/layout/Sidebar";
import DemoBanner from "@/components/layout/DemoBanner";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NetSentinel AI | Network Threat Intelligence",
  description:
    "AI-powered network traffic classification, anomaly detection and threat intelligence platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-[#020617] text-slate-100">
        <Sidebar />

        <div className="ml-64 min-h-screen min-w-0">
          <DemoBanner />

          {children}
        </div>
      </body>
    </html>
  );
}
