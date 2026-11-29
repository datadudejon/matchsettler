"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet, History, LogOut, ArrowUpRight } from "lucide-react";
import { useMatchSettlerWallet } from "./PollarShell";

export function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="6"
        fill="#0D1117"
        stroke="rgba(16, 185, 129, 0.45)"
        strokeWidth="1.25"
      />
      <path
        d="M8 9.5H15.5M8 14H20M8 18.5H13.5"
        stroke="#94A3B8"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M16.5 18L18.25 19.75L21.5 16"
        stroke="#10B981"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const wallet = useMatchSettlerWallet();
  const isDashboard = pathname?.startsWith("/dashboard");
  const isHome = pathname === "/";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/15 bg-[#07090D]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* Top Row on Mobile / Left Cluster on Desktop */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 text-[#F8FAFC] hover:opacity-90 sm:gap-2.5"
            >
              <BrandMark />
              <span className="shrink-0 whitespace-nowrap text-base font-semibold tracking-tight">
                MatchSettler
              </span>
            </Link>
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-emerald-300 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#14F195] animate-pulse" />
              DEVNET
            </span>
          </div>

          {/* Primary Route Pills */}
          <nav
            aria-label="Primary navigation"
            className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-400/15 bg-[#0D1117] p-0.5 text-xs"
          >
            <Link
              href="/"
              className={`whitespace-nowrap rounded-md px-2 py-1 font-medium transition sm:px-2.5 ${
                isHome
                  ? "bg-[#131922] text-[#F8FAFC] ring-1 ring-slate-400/20"
                  : "text-[#94A3B8] hover:text-[#F8FAFC]"
              }`}
            >
              Overview
            </Link>
            <Link
              href="/dashboard"
              className={`whitespace-nowrap rounded-md px-2 py-1 font-medium transition sm:px-2.5 ${
                isDashboard
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35"
                  : "text-[#94A3B8] hover:text-[#F8FAFC]"
              }`}
            >
              Dashboard
            </Link>
          </nav>
        </div>

        {/* Contextual Landing Anchors (Desktop Only) */}
        {isHome && (
          <nav
            aria-label="Overview sections"
            className="hidden items-center gap-5 text-xs font-medium text-[#94A3B8] lg:flex"
          >
            <a href="#workflow" className="transition hover:text-[#F8FAFC]">
              How it works
            </a>
            <a href="#math" className="transition hover:text-[#F8FAFC]">
              Match rules
            </a>
            <a href="#stack" className="transition hover:text-[#F8FAFC]">
              Stack
            </a>
          </nav>
        )}

        {/* Right Wallet & Quick CTA Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {wallet.isAuthenticated ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#0D1117] px-2.5 py-1.5 text-xs">
              <Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="font-mono tabular-nums text-[#F8FAFC]">
                {wallet.walletAddress.slice(0, 4)}...
                {wallet.walletAddress.slice(-4)}
              </span>
              <span className="font-mono text-[11px] text-[#64748B]">
                ({wallet.pollarEnabled ? "Pollar" : "Demo"})
              </span>
              {wallet.pollarEnabled && (
                <button
                  type="button"
                  onClick={wallet.openHistory}
                  className="ml-1 inline-flex items-center gap-1 rounded border border-slate-400/15 bg-[#131922] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8] transition hover:border-slate-400/30 hover:text-[#F8FAFC]"
                >
                  <History className="h-3 w-3" />
                  History
                </button>
              )}
              <button
                type="button"
                onClick={wallet.logout}
                className="ml-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#FB7185] transition hover:bg-rose-500/10"
              >
                <LogOut className="h-3 w-3" />
                Disconnect
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={wallet.loginGoogle}
                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Sign in with Google
              </button>
              <button
                type="button"
                onClick={wallet.loginSolana}
                className="rounded-lg border border-slate-400/20 bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] transition hover:border-slate-400/35 hover:bg-[#131922]"
              >
                Solana Wallet
              </button>
            </div>
          )}

          {isHome && (
            <Link
              href="/dashboard"
              className="hidden items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 sm:inline-flex"
            >
              Open dashboard
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
