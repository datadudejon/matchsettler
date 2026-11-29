import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { BrandMark } from "./SiteHeader";

const PROGRAM_ID = "91JbmFzCQd7MVdazN6BcS1aW4r844TaXyR9fDDzCgR4f";
const USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-400/15 bg-[#07090D]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-[#94A3B8] sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-center gap-2 text-[#F8FAFC]">
            <BrandMark />
            <span className="font-semibold tracking-tight">MatchSettler</span>
          </div>
          <span className="text-[#64748B]">
            3-way procurement matching and USDC settlement on Solana Devnet.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px]">
          <a
            href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#94A3B8] transition hover:text-emerald-300"
          >
            Program: {PROGRAM_ID.slice(0, 6)}...{PROGRAM_ID.slice(-6)}
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={`https://explorer.solana.com/address/${USDC_MINT}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#94A3B8] transition hover:text-emerald-300"
          >
            USDC mint: {USDC_MINT.slice(0, 6)}...{USDC_MINT.slice(-5)}
            <ExternalLink className="h-3 w-3" />
          </a>
          <Link href="/" className="font-sans font-medium text-[#94A3B8] hover:text-[#F8FAFC]">
            Overview
          </Link>
          <Link
            href="/dashboard"
            className="font-sans font-medium text-emerald-400 hover:text-emerald-300"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </footer>
  );
}
