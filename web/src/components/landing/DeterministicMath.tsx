export function DeterministicMath() {
  return (
    <section
      id="math"
      className="border-b border-slate-400/15 bg-[#0D1117]/40 py-16 sm:py-20"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
        {/* Left Rules Summary */}
        <div className="lg:col-span-5">
          <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
            Deterministic rules
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-3xl">
            On-chain tolerance checks
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            Every invoice runs through 3 checks in sequence before any USDC
            leaves the vault. Failing any check sets status to Disputed and
            computes a partial payout figure for buyer signoff.
          </p>

          <dl className="mt-6 space-y-4 text-sm">
            <div className="rounded-xl border border-slate-400/15 bg-[#0D1117] p-4">
              <dt className="font-mono text-xs font-semibold text-amber-300">
                1. SurchargeExceeded
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                Triggered when claimed freight or fuel surcharge is above the PO
                max surcharge cap.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-400/15 bg-[#0D1117] p-4">
              <dt className="font-mono text-xs font-semibold text-amber-300">
                2. QtyMismatch
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                Triggered when absolute difference between invoiced quantity and
                accepted GRN quantity exceeds floor(accepted * tolerance_bps /
                10000).
              </dd>
            </div>
            <div className="rounded-xl border border-slate-400/15 bg-[#0D1117] p-4">
              <dt className="font-mono text-xs font-semibold text-amber-300">
                3. PriceMismatch
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                Triggered when unit price variance exceeds floor(unit_price *
                tolerance_bps / 10000).
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Monospace Spec Card */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-400/20 bg-[#090C11]">
            <div className="flex items-center justify-between border-b border-slate-400/15 bg-[#0D1117] px-4 py-3">
              <span className="font-mono text-xs text-[#94A3B8]">
                evaluateThreeWayMatch · programs/matchsettler/src/lib.rs
              </span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                On-chain mirror
              </span>
            </div>

            <pre className="overflow-x-auto p-5 font-mono text-xs leading-6 text-[#F8FAFC] tabular-nums sm:text-[13px]">
              <code>{`escrow_amount      = ordered_qty * unit_price + max_surcharge
accepted_qty       = max(0, received_qty - damaged_qty)
total_invoiced     = invoiced_qty * invoiced_unit_price + surcharge_amount

// Check 1: Freight surcharge cap
if surcharge_amount > max_surcharge          -> Disputed (SurchargeExceeded)

// Check 2: Quantity tolerance (basis points)
if |invoiced_qty - accepted_qty|
   > floor(accepted_qty * tolerance_bps / 10000) -> Disputed (QtyMismatch)

// Check 3: Unit price tolerance (basis points)
if |invoiced_unit_price - unit_price|
   > floor(unit_price * tolerance_bps / 10000)   -> Disputed (PriceMismatch)

// Outcome A: Auto-settled in 1 transaction
Settled:
  supplier_payout = total_invoiced
  buyer_refund    = escrow_amount - total_invoiced

// Outcome B: Partial settlement via resolve_dispute()
Disputed:
  recommended_payout = accepted_qty * unit_price
                     + min(surcharge_amount, max_surcharge)`}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
