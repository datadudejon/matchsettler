import { ShieldCheck, Wallet, Flame, Volume2, Database } from "lucide-react";

const STACK_ITEMS = [
  {
    span: "md:col-span-3",
    name: "Solana Anchor",
    tag: "91JbmF...zCgR4f",
    Icon: ShieldCheck,
    iconColor: "text-emerald-400",
    description:
      "Holds buyer USDC in program-derived token vaults and enforces 3-way match tolerances across 4 instructions: create_po, record_grn, submit_invoice_and_settle, and resolve_dispute.",
  },
  {
    span: "md:col-span-3",
    name: "Pollar",
    tag: "@pollar/react",
    Icon: Wallet,
    iconColor: "text-emerald-300",
    description:
      "Handles Google sign-in, Solana wallet connections, transaction history modals, and USDC sendPayment payouts for buyer dispute settlements.",
  },
  {
    span: "md:col-span-2",
    name: "Firecrawl",
    tag: "firecrawl",
    Icon: Flame,
    iconColor: "text-amber-400",
    description:
      "Scrapes live carrier and diesel index pages such as eia.gov to verify claimed freight surcharges before invoice submission.",
  },
  {
    span: "md:col-span-2",
    name: "ElevenLabs",
    tag: "@elevenlabs/elevenlabs-js",
    Icon: Volume2,
    iconColor: "text-sky-400",
    description:
      "Converts settlement and discrepancy reports into spoken MP3 audio briefings for accounts payable teams, with browser speech fallback.",
  },
  {
    span: "md:col-span-2",
    name: "Supabase",
    tag: "PostgreSQL + fallback",
    Icon: Database,
    iconColor: "text-slate-300",
    description:
      "Stores purchase orders, goods received notes, invoices, Firecrawl evidence, and audit events, with an in-memory demo store fallback.",
  },
];

export function ConnectedStack() {
  return (
    <section id="stack" className="border-b border-slate-400/15 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
            Protocol stack
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-3xl">
            Connected tools
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            5 modules run the matching, verification, audio summary, and USDC
            payout flow.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
          {STACK_ITEMS.map((item) => {
            const Icon = item.Icon;
            return (
              <div
                key={item.name}
                className={`${item.span} flex flex-col justify-between rounded-2xl border border-slate-400/15 bg-[#0D1117] p-6 transition hover:border-slate-400/30`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-400/15 bg-[#131922]">
                        <Icon className={`h-4 w-4 ${item.iconColor}`} />
                      </span>
                      <h3 className="text-base font-semibold text-[#F8FAFC]">
                        {item.name}
                      </h3>
                    </div>
                    <span className="rounded bg-[#090C11] px-2 py-0.5 font-mono text-[11px] text-[#94A3B8] ring-1 ring-slate-400/15">
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
