import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";

const PROGRAM_ID = "91JbmFzCQd7MVdazN6BcS1aW4r844TaXyR9fDDzCgR4f";

export function BottomCta() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-400/20 bg-[#0D1117] p-6 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
              Live Devnet workspace
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-3xl">
              Run a live 3-way match on Solana Devnet
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
              Create a purchase order, log a receiving dock count on PO #1041 or
              a new order, verify freight fees with Firecrawl, and hear the
              ElevenLabs settlement briefing.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Open dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-400/20 bg-[#131922] px-5 py-3 text-sm font-medium text-[#F8FAFC] transition hover:border-slate-400/35"
            >
              Inspect program on Explorer
              <ExternalLink className="h-4 w-4 text-[#94A3B8]" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
