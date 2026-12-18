import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SparePulse — Vidarbha Industrial SOS & Dead-Stock Exchange",
  description:
    "Junction 2027 (Advantage Vidarbha) Problem 2 Prototype by Team PIXEL PIRATES. Locate nearby dead-stock spare parts, normalize messy catalogs, and issue Digital Gate-Passes in under 2 minutes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F4F5F7] text-[#0F172A] antialiased selection:bg-amber-200 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
