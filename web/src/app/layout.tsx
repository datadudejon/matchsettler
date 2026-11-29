import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PollarShell } from "@/components/PollarShell";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MatchSettler: 3-way procurement matching and USDC settlement on Solana",
  description:
    "Reconcile POs, GRNs, and invoices on Solana. Settle in USDC when the 3-way match passes. Firecrawl verifies freight surcharges, ElevenLabs reads dispute briefings aloud.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#07090D] text-[#F8FAFC] font-sans selection:bg-emerald-500/30 selection:text-emerald-100">
        <PollarShell>
          <Suspense
            fallback={
              <header className="sticky top-0 z-40 h-16 border-b border-slate-400/15 bg-[#07090D]/90 backdrop-blur-md" />
            }
          >
            <SiteHeader />
          </Suspense>
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </PollarShell>
      </body>
    </html>
  );
}
