"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  PackageCheck,
  FileText,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Flame,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  ArrowLeft,
  HelpCircle,
  X,
} from "lucide-react";
import { useMatchSettlerWallet } from "./PollarShell";
import type { PurchaseOrderRecord, AuditEventRecord } from "@/lib/supabase";

type RoleTab = "buyer" | "warehouse" | "supplier";

interface TourStep {
  targetId: string;
  tab?: RoleTab;
  title: string;
  body: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    targetId: "fund-po-btn",
    tab: "buyer",
    title: "1. Fund a purchase order",
    body: "In production, your ERP (SAP, Oracle, Dynamics) pushes PO data here via API. For this demo, the form is pre-filled. Click Fund PO to lock USDC in escrow.",
  },
  {
    targetId: "po-list-section",
    title: "2. Live 3-way match ledger",
    body: "Every PO appears here with its 3-stage status (1. Funded, 2. GRN logged, 3. Settled or Disputed), side-by-side ordered vs. received vs. invoiced counts, and buttons for voice briefings or dispute approval.",
  },
  {
    targetId: "warehouse-form",
    tab: "warehouse",
    title: "3. Warehouse: Log what arrived",
    body: "Pick a funded PO from the dropdown, enter how many units arrived and how many were damaged, then click Sign GRN On-Chain.",
  },
  {
    targetId: "supplier-form",
    tab: "supplier",
    title: "4. Supplier: Submit invoice",
    body: "Pick a PO with a logged GRN, click Verify to check the freight surcharge via Firecrawl, then click Submit Invoice & Settle. If all 3 match within tolerance, USDC pays out in under 1 second.",
  },
  {
    targetId: "audit-trail-section",
    title: "5. Immutable audit trail",
    body: "Every buyer, warehouse, supplier, and settlement event is logged here chronologically with Solana Explorer links.",
  },
];

export function MatchSettlerDashboard() {
  const wallet = useMatchSettlerWallet();
  const [activeTab, setActiveTab] = useState<RoleTab>("buyer");
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>([]);
  const [events, setEvents] = useState<AuditEventRecord[]>([]);
  const [dataSource, setDataSource] = useState<string>("loading");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [copiedPda, setCopiedPda] = useState<string | null>(null);

  // Buyer Create PO form
  const [itemName, setItemName] = useState("Titanium Aerospace Fasteners (M8)");
  const [orderedQty, setOrderedQty] = useState(100);
  const [unitPrice, setUnitPrice] = useState(20);
  const [tolerancePct, setTolerancePct] = useState(2); // shown as %, stored as bps
  const toleranceBps = tolerancePct * 100;
  const [maxSurcharge, setMaxSurcharge] = useState(60);
  const [supplierWallet, setSupplierWallet] = useState(
    "5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1"
  );
  const [inspectorWallet, setInspectorWallet] = useState(
    "3Kzh9qAqVWQhEsfQz7zEQL1EuSx5tyNLNSL2xS5x1234"
  );
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Anchored tooltip walkthrough (null = closed)
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [tourRect, setTourRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);

  // Warehouse GRN form
  const [selectedGrnPo, setSelectedGrnPo] = useState<number | "">("");
  const [receivedQty, setReceivedQty] = useState(95);
  const [damagedQty, setDamagedQty] = useState(0);
  const [grnNotes, setGrnNotes] = useState("Pallet seal intact; 5 units short-shipped.");

  // Supplier Invoice form
  const [selectedInvPo, setSelectedInvPo] = useState<number | "">("");
  const [invoicedQty, setInvoicedQty] = useState(100);
  const [invoicedUnitPrice, setInvoicedUnitPrice] = useState(20);
  const [surchargeAmount, setSurchargeAmount] = useState(45);
  const [surchargeUrl, setSurchargeUrl] = useState(
    "https://www.eia.gov/petroleum/gasdiesel/"
  );
  const [firecrawlResult, setFirecrawlResult] = useState<{
    verified: boolean;
    verdict: string;
    extractedEvidence: string;
  } | null>(null);

  const loadOrders = useCallback(async () => {
    const res = await fetch("/api/orders");
    const data = await res.json();
    setOrders(data.orders || []);
    setEvents(data.events || []);
    setDataSource(data.source || "demo-memory");
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/orders")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setOrders(data.orders || []);
        setEvents(data.events || []);
        setDataSource(data.source || "demo-memory");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem("matchsettler_tour_done") !== "1") {
        setTourStep(0);
      }
    } catch {
      setTourStep(0);
    }
  }, []);

  const dismissTour = useCallback(() => {
    setTourStep(null);
    setTourRect(null);
    try {
      localStorage.setItem("matchsettler_tour_done", "1");
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (tourStep === null) {
      setTourRect(null);
      return;
    }
    const step = TOUR_STEPS[tourStep];
    if (!step) {
      dismissTour();
      return;
    }
    if (step.tab && activeTab !== step.tab) {
      setActiveTab(step.tab);
    }

    const measure = () => {
      const el = document.getElementById(step.targetId);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setTourRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    };

    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(step.targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      window.setTimeout(measure, 220);
    }, 60);

    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(scrollTimer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [tourStep, activeTab, dismissTour]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  const copyPda = async (pda: string) => {
    try {
      await navigator.clipboard.writeText(pda);
      setCopiedPda(pda);
      setTimeout(() => setCopiedPda((prev) => (prev === pda ? null : prev)), 2000);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const playVoiceBriefing = async (text: string) => {
    setAudioPlaying(true);
    try {
      const res = await fetch("/api/voice-briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("audio/mpeg")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => setAudioPlaying(false);
        await audio.play();
        return;
      }
      // Browser speech synthesis fallback if ELEVENLABS_API_KEY is not configured
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.onend = () => setAudioPlaying(false);
        window.speechSynthesis.speak(utter);
      } else {
        setAudioPlaying(false);
      }
    } catch {
      setAudioPlaying(false);
    }
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const poId = Math.floor(1050 + Math.random() * 8900);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          po_id: poId,
          buyer_wallet:
            wallet.walletAddress || "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
          supplier_wallet: supplierWallet,
          inspector_wallet: inspectorWallet,
          item_name: itemName,
          ordered_qty: orderedQty,
          unit_price: unitPrice,
          tolerance_bps: toleranceBps,
          max_surcharge: maxSurcharge,
          tx_signature: `sol-po-${poId}-${Date.now().toString(36)}`,
        }),
      });
      if (res.ok) {
        await loadOrders();
        showToast(
          `PO #${poId} funded in Solana escrow ($${orderedQty * unitPrice + maxSurcharge} USDC).`
        );
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Could not create PO. Please try again.");
      }
    } catch {
      showToast("Network error while creating PO. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecordGrn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrnPo) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${selectedGrnPo}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "record_grn",
          received_qty: receivedQty,
          damaged_qty: damagedQty,
          notes: grnNotes,
          tx_signature: `sol-grn-${selectedGrnPo}-${Date.now().toString(36)}`,
        }),
      });
      if (res.ok) {
        await loadOrders();
        showToast(`Warehouse GRN recorded on-chain for PO #${selectedGrnPo}.`);
        setSelectedGrnPo("");
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Could not record GRN. Please try again.");
      }
    } catch {
      showToast("Network error while recording GRN.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySurcharge = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/verify-surcharge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surchargeUrl,
          claimedAmount: surchargeAmount,
          carrierName: "Freight / Fuel Index",
        }),
      });
      const data = await res.json();
      setFirecrawlResult(data);
      showToast(data.verdict || "Firecrawl check complete.");
    } catch {
      showToast("Could not verify surcharge right now.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvPo) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${selectedInvPo}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_invoice",
          invoiced_qty: invoicedQty,
          invoiced_unit_price: invoicedUnitPrice,
          surcharge_amount: surchargeAmount,
          surcharge_source_url: surchargeUrl,
          firecrawl_verdict: firecrawlResult?.verdict,
          firecrawl_evidence: firecrawlResult?.extractedEvidence,
          tx_signature: `sol-inv-${selectedInvPo}-${Date.now().toString(36)}`,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await loadOrders();
        showToast(`3-Way Match result for PO #${selectedInvPo}: ${data.order.status}`);
        setSelectedInvPo("");
        if (data.briefingText) {
          await playVoiceBriefing(data.briefingText);
        }
      } else {
        showToast(data.error || "Could not submit invoice.");
      }
    } catch {
      showToast("Network error while submitting invoice.");
    } finally {
      setBusy(false);
    }
  };

  const handleResolveDispute = async (po: PurchaseOrderRecord) => {
    setBusy(true);
    try {
      const accepted = Math.max(
        0,
        (po.grn?.received_qty ?? po.ordered_qty) - (po.grn?.damaged_qty ?? 0)
      );
      const payout =
        accepted * po.unit_price +
        Math.min(po.invoice?.surcharge_amount ?? 0, po.max_surcharge);

      const pollarTx = await wallet.sendUsdcPayout(po.supplier_wallet, payout);

      const res = await fetch(`/api/orders/${po.po_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resolve_dispute",
          approved_payout_amount: payout,
          tx_signature: pollarTx,
        }),
      });
      if (res.ok) {
        await loadOrders();
        showToast(`Dispute resolved. Released $${payout} USDC via Pollar and Solana.`);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Could not resolve dispute.");
      }
    } catch {
      showToast("Could not complete payout. Check your wallet connection.");
    } finally {
      setBusy(false);
    }
  };

  const totalEscrow = orders
    .filter((o) => o.status !== "Settled" && o.status !== "Refunded")
    .reduce((acc, o) => acc + o.ordered_qty * o.unit_price + o.max_surcharge, 0);
  const settledCount = orders.filter((o) => o.status === "Settled").length;
  const disputeCount = orders.filter((o) => o.status === "Disputed").length;

  const fundedOrders = orders.filter((o) => o.status === "Funded");
  const grnOrders = orders.filter((o) => o.status === "GrnRecorded");

  const selectedGrnOrder = fundedOrders.find((o) => o.po_id === selectedGrnPo);
  const selectedInvOrder = grnOrders.find((o) => o.po_id === selectedInvPo);

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-slate-400/15 bg-[#090C11] px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-emerald-400/60 focus:outline-none focus:ring-1 focus:ring-emerald-400/40";

  return (
    <div className="min-h-screen bg-[#07090D] text-[#F8FAFC]">
      {/* Dashboard Sub-Toolbar */}
      <div className="border-b border-slate-400/15 bg-[#0D1117]/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#0D1117] px-2.5 py-1 text-xs font-medium text-[#94A3B8] transition hover:border-slate-400/30 hover:text-[#F8FAFC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Overview
            </Link>
            <div>
              <h1 className="text-sm font-semibold text-[#F8FAFC] sm:text-base">
                Settlement desk
              </h1>
              <p className="text-[11px] text-[#94A3B8]">
                3-way procurement matching and USDC settlement on Solana
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-400/20 bg-[#0D1117] px-3 py-1 font-mono text-[11px] text-[#F8FAFC]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  dataSource === "supabase"
                    ? "bg-[#14F195] animate-pulse"
                    : "bg-amber-400"
                }`}
              />
              Solana Devnet ·{" "}
              {dataSource === "supabase" ? "Supabase Live" : "Demo Mode"}
            </span>
            <button
              type="button"
              onClick={() => setTourStep(0)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Walkthrough
            </button>
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/20 bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] transition hover:border-slate-400/35 hover:bg-[#131922]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="shrink-0 font-mono text-xs underline hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* KPI Ledger Strip */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-slate-400/15 border-t-2 border-t-slate-400/40 bg-[#0D1117] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Active escrow locked
            </p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-[#F8FAFC] tabular-nums sm:text-2xl">
              ${totalEscrow.toLocaleString()}{" "}
              <span className="text-xs font-normal text-[#64748B]">USDC</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-400/15 border-t-2 border-t-emerald-500/70 bg-[#0D1117] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Auto-settled POs
            </p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-emerald-400 tabular-nums sm:text-2xl">
              {settledCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-400/15 border-t-2 border-t-amber-500/70 bg-[#0D1117] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Flagged disputes
            </p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-amber-400 tabular-nums sm:text-2xl">
              {disputeCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-400/15 border-t-2 border-t-sky-400/70 bg-[#0D1117] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Settlement speed
            </p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-sky-400 tabular-nums sm:text-2xl">
              &lt; 1s{" "}
              <span className="text-xs font-normal text-[#64748B]">
                vs 60d net
              </span>
            </p>
          </div>
        </div>

        {/* Mobile-Safe Role Switcher */}
        <div className="mb-6">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-400/15 bg-[#0D1117] p-1 sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab("buyer")}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-medium transition sm:gap-1.5 sm:px-4 sm:text-sm ${
                activeTab === "buyer"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-[#94A3B8] hover:text-[#F8FAFC]"
              }`}
            >
              <ShieldCheck className="hidden h-4 w-4 shrink-0 sm:inline" />
              <span className="sm:hidden">1. Buyer</span>
              <span className="hidden sm:inline">1. Buyer / AP Manager</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("warehouse")}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-medium transition sm:gap-1.5 sm:px-4 sm:text-sm ${
                activeTab === "warehouse"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-[#94A3B8] hover:text-[#F8FAFC]"
              }`}
            >
              <PackageCheck className="hidden h-4 w-4 shrink-0 sm:inline" />
              <span className="sm:hidden">2. GRN</span>
              <span className="hidden sm:inline">2. Warehouse (GRN)</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  activeTab === "warehouse"
                    ? "bg-slate-950/20 text-slate-950"
                    : "bg-[#131922] text-sky-300"
                }`}
              >
                {fundedOrders.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("supplier")}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-medium transition sm:gap-1.5 sm:px-4 sm:text-sm ${
                activeTab === "supplier"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-[#94A3B8] hover:text-[#F8FAFC]"
              }`}
            >
              <FileText className="hidden h-4 w-4 shrink-0 sm:inline" />
              <span className="sm:hidden">3. Invoice</span>
              <span className="hidden sm:inline">3. Supplier (Invoice)</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  activeTab === "supplier"
                    ? "bg-slate-950/20 text-slate-950"
                    : "bg-[#131922] text-amber-300"
                }`}
              >
                {grnOrders.length}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left 2 Columns: Active Role Form + Purchase Orders */}
          <div className="space-y-6 lg:col-span-2">
            {activeTab === "buyer" && (
              <form
                onSubmit={handleCreatePo}
                className="rounded-2xl border border-slate-400/15 bg-[#0D1117] p-5 sm:p-6"
              >
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  New purchase order
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Funds lock in a Solana escrow vault and release only when warehouse receipt and invoice agree.
                  In production, your ERP pushes this data via API.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-[#94A3B8]">
                      What are you ordering?
                    </label>
                    <input
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="e.g. Titanium Aerospace Fasteners (M8)"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Quantity
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={orderedQty}
                        onChange={(e) => setOrderedQty(Number(e.target.value))}
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={1}
                        required
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        units
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Unit price (USDC)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={unitPrice}
                        onChange={(e) => setUnitPrice(Number(e.target.value))}
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={1}
                        required
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        USDC
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Tolerance (acceptable variance)
                    </label>
                    <select
                      value={tolerancePct}
                      onChange={(e) => setTolerancePct(Number(e.target.value))}
                      className={inputClass}
                    >
                      <option value={1}>1%: tight (manufacturing, aerospace)</option>
                      <option value={2}>2%: standard (most B2B)</option>
                      <option value={5}>5%: loose (bulk commodities)</option>
                      <option value={10}>10%: wide (construction, raw materials)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Max freight surcharge allowed (USDC)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={maxSurcharge}
                        onChange={(e) => setMaxSurcharge(Number(e.target.value))}
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={0}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        USDC
                      </span>
                    </div>
                  </div>
                </div>

                {/* Advanced: wallet addresses */}
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((v) => !v)}
                    className="flex items-center gap-1.5 text-xs text-[#64748B] hover:text-[#94A3B8]"
                  >
                    <span>{showAdvanced ? "▾" : "▸"}</span>
                    Advanced: supplier &amp; inspector wallet addresses
                    <span className="ml-1 rounded bg-[#131922] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8] ring-1 ring-slate-400/15">
                      pre-filled with demo wallets
                    </span>
                  </button>
                  {showAdvanced && (
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-[#94A3B8]">
                          Supplier wallet
                        </label>
                        <input
                          value={supplierWallet}
                          onChange={(e) => setSupplierWallet(e.target.value)}
                          className={`${inputClass} font-mono text-xs`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#94A3B8]">
                          Warehouse inspector wallet
                        </label>
                        <input
                          value={inspectorWallet}
                          onChange={(e) => setInspectorWallet(e.target.value)}
                          className={`${inputClass} font-mono text-xs`}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/15 pt-4">
                  <span className="text-xs text-[#94A3B8]">
                    Escrow deposit for this PO:{" "}
                    <strong className="font-mono text-sm text-[#F8FAFC] tabular-nums">
                      ${(orderedQty * unitPrice + maxSurcharge).toLocaleString()} USDC
                    </strong>
                  </span>
                  <button
                    id="fund-po-btn"
                    disabled={busy}
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {busy ? "Funding..." : "Fund PO"} <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {activeTab === "warehouse" && (
              <form
                id="warehouse-form"
                onSubmit={handleRecordGrn}
                className="rounded-2xl border border-slate-400/15 bg-[#0D1117] p-5 sm:p-6"
              >
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Log goods received note (GRN)
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Record how many units arrived and how many were damaged. The
                  inspector signs this on-chain.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Select funded PO
                    </label>
                    <select
                      value={selectedGrnPo}
                      onChange={(e) =>
                        setSelectedGrnPo(
                          e.target.value ? Number(e.target.value) : ""
                        )
                      }
                      className={inputClass}
                      required
                    >
                      <option value="">Choose a funded PO</option>
                      {fundedOrders.map((o) => (
                        <option key={o.po_id} value={o.po_id}>
                          PO #{o.po_id}: {o.item_name} (Ordered: {o.ordered_qty})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedGrnOrder && (
                    <div className="sm:col-span-2 rounded-xl border border-sky-500/25 bg-[#090C11] p-3 font-mono text-xs text-[#94A3B8] tabular-nums">
                      <span className="text-sky-300">
                        PO #{selectedGrnOrder.po_id}:
                      </span>{" "}
                      {selectedGrnOrder.ordered_qty} ordered @ $
                      {selectedGrnOrder.unit_price} · Max freight $
                      {selectedGrnOrder.max_surcharge} · Tolerance{" "}
                      {selectedGrnOrder.tolerance_bps} bps
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Received quantity
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={receivedQty}
                        onChange={(e) => setReceivedQty(Number(e.target.value))}
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={0}
                        required
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        units
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Damaged quantity
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={damagedQty}
                        onChange={(e) => setDamagedQty(Number(e.target.value))}
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={0}
                        required
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        units
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Inspection notes
                    </label>
                    <input
                      value={grnNotes}
                      onChange={(e) => setGrnNotes(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="mt-5 flex justify-end border-t border-slate-400/15 pt-4">
                  <button
                    disabled={busy || !selectedGrnPo}
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                  >
                    Sign GRN On-Chain <PackageCheck className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {activeTab === "supplier" && (
              <form
                id="supplier-form"
                onSubmit={handleSubmitInvoice}
                className="rounded-2xl border border-slate-400/15 bg-[#0D1117] p-5 sm:p-6"
              >
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Submit invoice and run 3-way match
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Verify freight surcharges with Firecrawl, then submit the
                  invoice. If the 3-way match passes, USDC settles on Solana. If
                  not, you get an audio dispute briefing.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Select GRN-verified PO
                    </label>
                    <select
                      value={selectedInvPo}
                      onChange={(e) =>
                        setSelectedInvPo(
                          e.target.value ? Number(e.target.value) : ""
                        )
                      }
                      className={inputClass}
                      required
                    >
                      <option value="">Choose a PO with GRN recorded</option>
                      {grnOrders.map((o) => (
                        <option key={o.po_id} value={o.po_id}>
                          PO #{o.po_id}: {o.item_name} (Accepted:{" "}
                          {(o.grn?.received_qty ?? 0) -
                            (o.grn?.damaged_qty ?? 0)}
                          )
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedInvOrder && (
                    <div className="sm:col-span-2 rounded-xl border border-amber-500/25 bg-[#090C11] p-3 font-mono text-xs text-[#94A3B8] tabular-nums">
                      <span className="text-emerald-300">
                        PO #{selectedInvOrder.po_id}:
                      </span>{" "}
                      Accepted{" "}
                      {(selectedInvOrder.grn?.received_qty ?? 0) -
                        (selectedInvOrder.grn?.damaged_qty ?? 0)}{" "}
                      of {selectedInvOrder.ordered_qty} ordered · Unit price $
                      {selectedInvOrder.unit_price} · Max freight $
                      {selectedInvOrder.max_surcharge} · Tolerance{" "}
                      {selectedInvOrder.tolerance_bps} bps
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Invoiced quantity
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={invoicedQty}
                        onChange={(e) => setInvoicedQty(Number(e.target.value))}
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={1}
                        required
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        units
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Invoiced unit price (USDC)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={invoicedUnitPrice}
                        onChange={(e) =>
                          setInvoicedUnitPrice(Number(e.target.value))
                        }
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={1}
                        required
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        USDC
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Freight / fuel surcharge (USDC)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={surchargeAmount}
                        onChange={(e) =>
                          setSurchargeAmount(Number(e.target.value))
                        }
                        className={`${inputClass} pr-14 font-mono tabular-nums`}
                        min={0}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 pt-1 font-mono text-[11px] text-[#64748B]">
                        USDC
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#94A3B8]">
                      Surcharge index / carrier URL (Firecrawl)
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        value={surchargeUrl}
                        onChange={(e) => setSurchargeUrl(e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-400/15 bg-[#090C11] px-3 py-2 font-mono text-xs text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none focus:ring-1 focus:ring-emerald-400/40"
                      />
                      <button
                        type="button"
                        onClick={handleVerifySurcharge}
                        disabled={busy}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-50"
                      >
                        <Flame className="h-3.5 w-3.5" /> Verify
                      </button>
                    </div>
                  </div>
                </div>

                {firecrawlResult && (
                  <div className="mt-4 rounded-xl border border-slate-400/15 bg-[#090C11] p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                          firecrawlResult.verified
                            ? "border border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                            : "border border-amber-500/35 bg-amber-500/10 text-amber-300"
                        }`}
                      >
                        {firecrawlResult.verified ? "Verified" : "Needs review"}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        Firecrawl check
                      </span>
                    </div>
                    <p className="mt-2 font-medium text-[#F8FAFC]">
                      {firecrawlResult.verdict}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[#94A3B8]">
                      {firecrawlResult.extractedEvidence}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex justify-end border-t border-slate-400/15 pt-4">
                  <button
                    disabled={busy || !selectedInvPo}
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                  >
                    Submit Invoice &amp; Settle <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {/* Purchase Orders List */}
            <div
              id="po-list-section"
              className="rounded-2xl border border-slate-400/15 bg-[#0D1117] p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Purchase orders and 3-way match status
                </h2>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {orders.length} total
                </span>
              </div>

              <div className="space-y-4">
                {orders.map((po) => {
                  const acceptedQty = po.grn
                    ? po.grn.received_qty - po.grn.damaged_qty
                    : null;
                  const stageGrnDone = Boolean(po.grn) || po.status !== "Funded";
                  const stageFinalDone =
                    po.status === "Settled" ||
                    po.status === "Disputed" ||
                    po.status === "Refunded";
                  const escrowTotal =
                    po.ordered_qty * po.unit_price + po.max_surcharge;
                  const settledPayout = po.invoice
                    ? po.dispute_reason !== "None"
                      ? (acceptedQty ?? po.ordered_qty) * po.unit_price +
                        Math.min(po.invoice.surcharge_amount, po.max_surcharge)
                      : po.invoice.invoiced_qty * po.invoice.invoiced_unit_price +
                        po.invoice.surcharge_amount
                    : 0;
                  const settledRefund = Math.max(0, escrowTotal - settledPayout);

                  return (
                    <div
                      key={po.po_id}
                      className="rounded-xl border border-slate-400/15 bg-[#090C11] p-4"
                    >
                      {/* Top Header */}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                              PO #{po.po_id}
                            </span>
                            <span className="text-sm font-semibold text-[#F8FAFC]">
                              {po.item_name}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-[#64748B]">
                            <span className="truncate">
                              PDA: {po.po_pda.slice(0, 8)}...{po.po_pda.slice(-6)}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyPda(po.po_pda)}
                              title="Copy PDA address"
                              className="inline-flex items-center gap-1 rounded border border-slate-400/15 bg-[#131922] px-1.5 py-0.5 text-[10px] text-[#94A3B8] transition hover:text-[#F8FAFC]"
                            >
                              {copiedPda === po.po_pda ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-emerald-400" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                            po.status === "Settled"
                              ? "border border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                              : po.status === "Disputed"
                                ? "border border-amber-500/35 bg-amber-500/10 text-amber-300"
                                : "border border-sky-500/35 bg-sky-500/10 text-sky-300"
                          }`}
                        >
                          {po.status === "Settled" && (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {po.status === "Disputed" && (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {po.status}
                          {po.dispute_reason !== "None"
                            ? ` (${po.dispute_reason})`
                            : ""}
                        </span>
                      </div>

                      {/* 3-Stage Progress Indicator */}
                      <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-[10px] uppercase sm:tracking-wider">
                        <div className="flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-1 text-emerald-300 sm:gap-1.5 sm:px-2">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span className="whitespace-nowrap sm:hidden">
                            1. Funded
                          </span>
                          <span className="hidden whitespace-nowrap sm:inline">
                            1. PO funded
                          </span>
                        </div>
                        <div
                          className={`flex items-center gap-1 rounded-md border px-1.5 py-1 sm:gap-1.5 sm:px-2 ${
                            stageGrnDone
                              ? "border-sky-500/25 bg-sky-500/10 text-sky-300"
                              : "border-slate-400/15 bg-[#131922] text-[#64748B]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              stageGrnDone ? "bg-sky-400" : "bg-slate-600"
                            }`}
                          />
                          <span className="whitespace-nowrap sm:hidden">
                            2. GRN
                          </span>
                          <span className="hidden whitespace-nowrap sm:inline">
                            2. GRN logged
                          </span>
                        </div>
                        <div
                          className={`flex items-center gap-1 rounded-md border px-1.5 py-1 sm:gap-1.5 sm:px-2 ${
                            po.status === "Settled"
                              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                              : po.status === "Disputed"
                                ? "border-amber-500/25 bg-amber-500/10 text-amber-300"
                                : stageFinalDone
                                  ? "border-slate-400/25 bg-[#131922] text-[#F8FAFC]"
                                  : "border-slate-400/15 bg-[#131922] text-[#64748B]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              po.status === "Settled"
                                ? "bg-emerald-400"
                                : po.status === "Disputed"
                                  ? "bg-amber-400"
                                  : "bg-slate-600"
                            }`}
                          />
                          <span className="whitespace-nowrap">
                            3. {po.status === "Disputed" ? "Disputed" : "Settled"}
                          </span>
                        </div>
                      </div>

                      {/* 3-Way Comparison Cells */}
                      <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-slate-400/15 bg-[#131922] p-3 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-[#94A3B8]">1. PO ordered</span>
                          <p className="mt-0.5 font-mono font-semibold text-[#F8FAFC] tabular-nums">
                            {po.ordered_qty} units @ ${po.unit_price}
                          </p>
                        </div>
                        <div className="border-t border-slate-400/15 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                          <span className="text-[#94A3B8]">2. Warehouse GRN</span>
                          <p className="mt-0.5 font-mono font-semibold text-[#F8FAFC] tabular-nums">
                            {acceptedQty !== null
                              ? `${acceptedQty} accepted (${po.grn?.damaged_qty} dmg)`
                              : "Pending"}
                          </p>
                        </div>
                        <div className="border-t border-slate-400/15 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                          <span className="text-[#94A3B8]">3. Supplier invoice</span>
                          <p className="mt-0.5 font-mono font-semibold text-[#F8FAFC] tabular-nums">
                            {po.invoice
                              ? `${po.invoice.invoiced_qty} units + $${po.invoice.surcharge_amount} fee`
                              : "Pending"}
                          </p>
                        </div>
                      </div>

                      {/* Firecrawl & Settlement Readout */}
                      {(po.invoice?.firecrawl_verdict ||
                        (po.status === "Settled" && po.invoice)) && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-400/15 bg-[#0D1117] px-3 py-2 text-[11px]">
                          {po.invoice?.firecrawl_verdict && (
                            <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                              <Flame className="h-3 w-3 shrink-0 text-amber-400" />
                              {po.invoice.firecrawl_verdict}
                            </span>
                          )}
                          {po.status === "Settled" && po.invoice && (
                            <span className="font-mono text-emerald-300 tabular-nums">
                              Paid: ${settledPayout.toLocaleString()} USDC ·
                              Refunded: ${settledRefund.toLocaleString()} USDC
                            </span>
                          )}
                        </div>
                      )}

                      {/* Action Footer */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={audioPlaying}
                            onClick={() =>
                              playVoiceBriefing(
                                `Purchase Order ${po.po_id} for ${po.item_name} is currently ${po.status}. ${
                                  acceptedQty !== null
                                    ? `Warehouse accepted ${acceptedQty} out of ${po.ordered_qty} ordered units.`
                                    : "Awaiting warehouse goods received note."
                                }`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#131922] px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] transition hover:border-sky-400/40 disabled:opacity-50"
                          >
                            <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                            {audioPlaying ? "Speaking..." : "Play briefing"}
                          </button>

                          {po.tx_signature && (
                            <a
                              href={`https://explorer.solana.com/tx/${po.tx_signature}?cluster=devnet`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#131922] px-2.5 py-1.5 font-mono text-[11px] text-[#94A3B8] transition hover:border-emerald-400/40 hover:text-emerald-300"
                            >
                              Explorer <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>

                        {po.status === "Disputed" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResolveDispute(po)}
                            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
                          >
                            Approve partial payout
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Live Audit Trail */}
          <div
            id="audit-trail-section"
            className="rounded-2xl border border-slate-400/15 bg-[#0D1117] p-5 sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Live 3-way match audit trail
              </h2>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {events.length} events
              </span>
            </div>

            <div className="space-y-3 border-l border-slate-400/20 pl-3.5">
              {events.map((evt) => {
                const roleTone =
                  evt.actor_role === "Buyer"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : evt.actor_role === "Warehouse"
                      ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                      : evt.actor_role === "Supplier"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        : "border-slate-400/25 bg-[#131922] text-[#F8FAFC]";

                return (
                  <div
                    key={evt.id}
                    className="relative rounded-xl border border-slate-400/15 bg-[#090C11] p-3 text-xs"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[19px] top-4 h-2 w-2 rounded-full border border-[#07090D] bg-emerald-400"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                          PO #{evt.po_id}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${roleTone}`}
                        >
                          {evt.actor_role}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                        {new Date(evt.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#94A3B8]">
                      {evt.summary}
                    </p>
                    {evt.tx_signature && (
                      <a
                        href={`https://explorer.solana.com/tx/${evt.tx_signature}?cluster=devnet`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-[#64748B] transition hover:text-emerald-300"
                      >
                        Tx: {evt.tx_signature.slice(0, 12)}...
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Anchored Tooltip Walkthrough Overlay */}
      {tourStep !== null && tourRect && TOUR_STEPS[tourStep] && (() => {
        const step = TOUR_STEPS[tourStep];
        const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
        const viewportW = typeof window !== "undefined" ? window.innerWidth : 1200;
        const placeBelow = tourRect.top + tourRect.height + 210 < viewportH || tourRect.top < 200;
        const tooltipWidth = Math.min(340, viewportW - 24);
        const rawLeft = tourRect.left + tourRect.width / 2 - tooltipWidth / 2;
        const clampedLeft = Math.max(12, Math.min(rawLeft, viewportW - tooltipWidth - 12));
        const tooltipTop = placeBelow
          ? Math.min(tourRect.top + tourRect.height + 14, viewportH - 190)
          : Math.max(12, tourRect.top - 186);

        return (
          <div className="fixed inset-0 z-50 pointer-events-none">
            {/* Spotlight ring around target element */}
            <div
              className="fixed rounded-xl ring-2 ring-emerald-400 shadow-[0_0_0_9999px_rgba(7,9,13,0.68)] transition-all duration-200"
              style={{
                top: tourRect.top - 6,
                left: tourRect.left - 6,
                width: tourRect.width + 12,
                height: tourRect.height + 12,
              }}
            >
              {/* Pulsing hotspot dot */}
              <span className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-400" />
              </span>
            </div>

            {/* Anchored Tooltip Card */}
            <div
              role="dialog"
              aria-label={step.title}
              className="pointer-events-auto fixed rounded-2xl border border-emerald-500/40 bg-[#0D1117] p-4 shadow-2xl shadow-black/70"
              style={{
                top: tooltipTop,
                left: clampedLeft,
                width: tooltipWidth,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  {tourStep + 1} / {TOUR_STEPS.length}
                </span>
                <button
                  type="button"
                  onClick={dismissTour}
                  aria-label="Close walkthrough"
                  className="rounded p-0.5 text-[#64748B] transition hover:text-[#F8FAFC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h3 className="mt-2 text-sm font-semibold text-[#F8FAFC]">
                {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                {step.body}
              </p>

              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-400/15 pt-3">
                <button
                  type="button"
                  onClick={dismissTour}
                  className="text-xs text-[#64748B] transition hover:text-[#94A3B8]"
                >
                  Skip tour
                </button>

                <div className="flex items-center gap-2">
                  {tourStep > 0 && (
                    <button
                      type="button"
                      onClick={() => setTourStep(tourStep - 1)}
                      className="rounded-lg border border-slate-400/20 bg-[#131922] px-2.5 py-1 text-xs font-medium text-[#F8FAFC] transition hover:border-slate-400/35"
                    >
                      Back
                    </button>
                  )}
                  {tourStep < TOUR_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setTourStep(tourStep + 1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                    >
                      Next <ArrowRight className="h-3 w-3" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={dismissTour}
                      className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                    >
                      Done
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
