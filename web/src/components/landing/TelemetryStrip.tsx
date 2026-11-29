import { ExternalLink } from "lucide-react";

const PROGRAM_ID = "91JbmFzCQd7MVdazN6BcS1aW4r844TaXyR9fDDzCgR4f";
const USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";

export function TelemetryStrip() {
  return (
    <section
      aria-label="Solana Devnet telemetry"
      className="border-b border-slate-400/15 bg-[#0D1117]/60"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-slate-400/15 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="px-4 py-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#64748B]">
            Anchor program
          </p>
          <a
            href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#F8FAFC] transition hover:text-emerald-300"
          >
            {PROGRAM_ID.slice(0, 6)}...{PROGRAM_ID.slice(-6)}
            <ExternalLink className="h-3.5 w-3.5 text-emerald-400" />
          </a>
        </div>

        <div className="border-l border-slate-400/15 px-4 py-4 sm:px-6 lg:border-l-0">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#64748B]">
            Settlement token
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC]">
            Devnet USDC{" "}
            <span className="text-xs font-normal text-[#94A3B8]">
              ({USDC_MINT.slice(0, 6)}...{USDC_MINT.slice(-5)})
            </span>
          </p>
        </div>

        <div className="px-4 py-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#64748B]">
            Match check
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
            Deterministic bps (&lt;= 5000)
          </p>
        </div>

        <div className="border-l border-slate-400/15 px-4 py-4 sm:px-6 lg:border-l-0">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#64748B]">
            Settlement time
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-sky-400 tabular-nums">
            &lt; 1 second{" "}
            <span className="text-xs font-normal text-[#94A3B8]">
              vs 60-day net
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
