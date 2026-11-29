"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  ShieldCheck,
  PackageCheck,
} from "lucide-react";
import { evaluateThreeWayMatch } from "@/lib/solana";

interface TraceScenario {
  id: "matched" | "qty" | "surcharge";
  statusLabel: string;
  poId: number;
  pdaShort: string;
  itemName: string;
  orderedQty: number;
  unitPrice: number;
  toleranceBps: number;
  maxSurcharge: number;
  receivedQty: number;
  damagedQty: number;
  invoicedQty: number;
  invoicedUnitPrice: number;
  surchargeAmount: number;
  firecrawlNote: string;
}

const SCENARIOS: TraceScenario[] = [
  {
    id: "matched",
    statusLabel: "Matched",
    poId: 1040,
    pdaShort: "4vJ9...bkLKi",
    itemName: "6061-T6 Aluminum Extrusion Bars (2m)",
    orderedQty: 50,
    unitPrice: 40,
    toleranceBps: 200,
    maxSurcharge: 100,
    receivedQty: 50,
    damagedQty: 0,
    invoicedQty: 50,
    invoicedUnitPrice: 40,
    surchargeAmount: 45,
    firecrawlNote: "EIA diesel index verified",
  },
  {
    id: "qty",
    statusLabel: "Short ship",
    poId: 1041,
    pdaShort: "7xKX...sgAsU",
    itemName: "CNC Precision Bearings (SKF-6205-2RS)",
    orderedQty: 100,
    unitPrice: 25,
    toleranceBps: 200,
    maxSurcharge: 75,
    receivedQty: 92,
    damagedQty: 2,
    invoicedQty: 100,
    invoicedUnitPrice: 25,
    surchargeAmount: 45,
    firecrawlNote: "10-unit variance exceeds 200 bps",
  },
  {
    id: "surcharge",
    statusLabel: "Fee cap",
    poId: 1042,
    pdaShort: "9mQp...rT4Vx",
    itemName: "Titanium Aerospace Fasteners (M8)",
    orderedQty: 100,
    unitPrice: 20,
    toleranceBps: 200,
    maxSurcharge: 60,
    receivedQty: 100,
    damagedQty: 0,
    invoicedQty: 100,
    invoicedUnitPrice: 20,
    surchargeAmount: 145,
    firecrawlNote: "Claimed $145 exceeds $60 cap",
  },
];

export function HeroTrace() {
  const [selectedId, setSelectedId] = useState<TraceScenario["id"]>("matched");
  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  const match = evaluateThreeWayMatch({
    orderedQty: scenario.orderedQty,
    unitPrice: scenario.unitPrice,
    toleranceBps: scenario.toleranceBps,
    maxSurcharge: scenario.maxSurcharge,
    receivedQty: scenario.receivedQty,
    damagedQty: scenario.damagedQty,
    invoicedQty: scenario.invoicedQty,
    invoicedUnitPrice: scenario.invoicedUnitPrice,
    surchargeAmount: scenario.surchargeAmount,
  });

  return (
    <section className="relative overflow-hidden border-b border-slate-400/15 bg-ledger-grid">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.09),transparent_60%)]"
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:py-24">
        {/* Left Copy Column */}
        <div className="lg:col-span-7">
          <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-emerald-500/30 bg-[#0D1117]/90 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-emerald-300">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#14F195] animate-pulse" />
            <span>Solana Devnet · Anchor PDA Escrow · USDC</span>
          </div>

          <h1 className="mt-5 text-3xl font-semibold tracking-[-0.025em] text-[#F8FAFC] sm:text-5xl sm:leading-[1.08]">
            Match purchase orders, receipts, and invoices. Settle in USDC on Solana.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
            Buyers lock PO funds in a Solana escrow vault. Warehouse signs the
            delivery count on-chain. Suppliers verify freight surcharges with
            Firecrawl, then submit the invoice. If the 3-way match passes, USDC
            pays out in under a second.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Open live dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#math"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-400/20 bg-[#0D1117] px-5 py-3 text-sm font-medium text-[#F8FAFC] transition hover:border-slate-400/35 hover:bg-[#131922]"
            >
              Inspect match rules
            </a>
          </div>
        </div>

        {/* Right Interactive Settlement Trace Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-400/20 bg-[#0D1117] p-5 shadow-2xl shadow-black/50">
            {/* Scenario Switcher */}
            <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-slate-400/15 bg-[#090C11] p-1">
              {SCENARIOS.map((item) => {
                const active = item.id === scenario.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`rounded-lg px-2 py-1.5 text-center transition ${
                      active
                        ? "bg-[#131922] text-[#F8FAFC] ring-1 ring-slate-400/25"
                        : "text-[#64748B] hover:text-[#94A3B8]"
                    }`}
                  >
                    <span className="block font-mono text-[11px] font-semibold tabular-nums">
                      PO #{item.poId}
                    </span>
                    <span className="mt-0.5 block whitespace-nowrap text-[11px] font-medium">
                      {item.statusLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Trace Header */}
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-400/15 pb-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                    PO #{scenario.poId}
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    PDA: {scenario.pdaShort}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-[#F8FAFC]">
                  {scenario.itemName}
                </p>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  match.matched
                    ? "border border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                    : "border border-amber-500/35 bg-amber-500/10 text-amber-300"
                }`}
              >
                {match.matched ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                {match.matched ? "Settled" : `Disputed (${match.disputeReason})`}
              </span>
            </div>

            {/* 3-Step Trace Rows */}
            <div className="mt-4 space-y-2.5">
              <div className="rounded-xl border border-slate-400/15 bg-[#131922] p-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    01 · PO locked
                  </span>
                  <span className="tabular-nums text-[#64748B]">
                    tol: {scenario.toleranceBps} bps
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-[#F8FAFC] tabular-nums">
                  {scenario.orderedQty} units @ ${scenario.unitPrice}.00 + $
                  {scenario.maxSurcharge}.00 cap = ${match.escrowAmount.toLocaleString()}.00
                  USDC
                </p>
              </div>

              <div className="rounded-xl border border-slate-400/15 bg-[#131922] p-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <PackageCheck className="h-3.5 w-3.5 text-sky-400" />
                    02 · Warehouse GRN
                  </span>
                  <span className="tabular-nums text-sky-300">
                    {match.acceptedQty} accepted
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-[#F8FAFC] tabular-nums">
                  {scenario.receivedQty} received, {scenario.damagedQty} damaged
                </p>
              </div>

              <div className="rounded-xl border border-slate-400/15 bg-[#131922] p-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <FileCheck2 className="h-3.5 w-3.5 text-amber-400" />
                    03 · Invoice and Firecrawl
                  </span>
                  <span
                    className={`font-mono text-[11px] ${
                      match.matched ? "text-emerald-300" : "text-amber-300"
                    }`}
                  >
                    {scenario.firecrawlNote}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-[#F8FAFC] tabular-nums">
                  {scenario.invoicedQty} units @ ${scenario.invoicedUnitPrice}.00 + $
                  {scenario.surchargeAmount}.00 freight = $
                  {match.totalInvoiced.toLocaleString()}.00
                </p>
              </div>
            </div>

            {/* Payout Split Footer */}
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-400/15 bg-[#090C11] p-3 font-mono text-xs tabular-nums">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#64748B]">
                  {match.matched ? "Paid supplier" : "Recommended payout"}
                </span>
                <span
                  className={`mt-0.5 block text-sm font-semibold ${
                    match.matched ? "text-emerald-400" : "text-amber-300"
                  }`}
                >
                  ${match.recommendedPayout.toLocaleString()}.00 USDC
                </span>
              </div>
              <div className="border-l border-slate-400/15 pl-3">
                <span className="block text-[10px] uppercase tracking-wider text-[#64748B]">
                  Refunded buyer
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-[#F8FAFC]">
                  ${match.refundAmount.toLocaleString()}.00 USDC
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
