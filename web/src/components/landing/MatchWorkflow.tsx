import { ShieldCheck, PackageCheck, FileText } from "lucide-react";

const STEPS = [
  {
    code: "01 / BUYER",
    title: "Buyer locks escrow",
    instruction: "create_po",
    state: "Status: Funded",
    accent: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    Icon: ShieldCheck,
    body: "Buyer creates a purchase order, deposits ordered value plus max freight allowance in USDC into a PO vault PDA, and sets basis-point tolerances up to 5000 bps (50%).",
  },
  {
    code: "02 / WAREHOUSE",
    title: "Warehouse signs GRN",
    instruction: "record_grn",
    state: "Status: GrnRecorded",
    accent: "text-sky-400 border-sky-500/30 bg-sky-500/10",
    Icon: PackageCheck,
    body: "Receiving dock inspector records physical received units, damaged units, and a receipt hash on-chain. Accepted quantity becomes received minus damaged.",
  },
  {
    code: "03 / SUPPLIER",
    title: "Supplier invoices and settles",
    instruction: "submit_invoice_and_settle",
    state: "Status: Settled or Disputed",
    accent: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    Icon: FileText,
    body: "Supplier checks freight surcharges against live carrier or fuel index pages via Firecrawl, then submits the invoice. Matched invoices pay USDC at once; mismatches flag a dispute and generate an audio briefing.",
  },
];

export function MatchWorkflow() {
  return (
    <section id="workflow" className="border-b border-slate-400/15 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
            3-party workflow
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-3xl">
            How 3-way matching works
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            Each role signs a single on-chain instruction. No funds leave the
            escrow vault until quantity, unit price, and freight surcharge pass
            or the buyer approves a partial settlement.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.Icon;
            return (
              <div
                key={step.code}
                className="flex flex-col justify-between rounded-2xl border border-slate-400/15 bg-[#0D1117] p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      {step.code}
                    </span>
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${step.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-semibold text-[#F8FAFC]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                    {step.body}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/15 pt-4 font-mono text-[11px]">
                  <span className="rounded bg-[#090C11] px-2 py-1 text-[#F8FAFC] ring-1 ring-slate-400/15">
                    {step.instruction}()
                  </span>
                  <span className="text-[#64748B]">{step.state}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
