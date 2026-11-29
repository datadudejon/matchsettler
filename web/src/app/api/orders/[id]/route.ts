import { NextRequest, NextResponse } from "next/server";
import { evaluateThreeWayMatch } from "@/lib/solana";
import { updateOrderRecord } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const poId = Number(id);
    const body = await req.json();

    if (body.action === "record_grn") {
      const { received_qty, damaged_qty, notes, tx_signature } = body;
      const grnHash = Array.from({ length: 32 }, () =>
        Math.floor(Math.random() * 256)
          .toString(16)
          .padStart(2, "0")
      ).join("");

      const updated = await updateOrderRecord(
        poId,
        (existing) => ({
          ...existing,
          status: "GrnRecorded",
          tx_signature: tx_signature || existing.tx_signature,
          grn: {
            received_qty: Number(received_qty),
            damaged_qty: Number(damaged_qty ?? 0),
            grn_hash: grnHash,
            notes: notes || "",
            tx_signature: tx_signature || null,
          },
        }),
        {
          po_id: poId,
          actor_role: "Warehouse",
          event_type: "GRN_RECORDED",
          summary: `Warehouse logged ${received_qty} received (${damaged_qty ?? 0} damaged) for PO #${poId}.`,
          tx_signature: tx_signature || null,
        }
      );

      if (!updated) {
        return NextResponse.json({ error: "PO not found" }, { status: 404 });
      }
      return NextResponse.json({ order: updated });
    }

    if (body.action === "submit_invoice") {
      const {
        invoiced_qty,
        invoiced_unit_price,
        surcharge_amount,
        surcharge_source_url,
        firecrawl_verdict,
        firecrawl_evidence,
        tx_signature,
      } = body;

      let matchSummary = "";
      let briefingText = "";
      let eventType = "AUTO_SETTLED";

      const updated = await updateOrderRecord(
        poId,
        (existing) => {
          const receivedQty = existing.grn?.received_qty ?? existing.ordered_qty;
          const damagedQty = existing.grn?.damaged_qty ?? 0;

          const match = evaluateThreeWayMatch({
            orderedQty: existing.ordered_qty,
            unitPrice: existing.unit_price,
            toleranceBps: existing.tolerance_bps,
            maxSurcharge: existing.max_surcharge,
            receivedQty,
            damagedQty,
            invoicedQty: Number(invoiced_qty),
            invoicedUnitPrice: Number(invoiced_unit_price),
            surchargeAmount: Number(surcharge_amount ?? 0),
          });

          eventType = match.matched ? "AUTO_SETTLED" : "DISPUTE_RAISED";
          matchSummary = match.matched
            ? `3-Way Match passed! Auto-settled $${match.recommendedPayout} USDC to supplier; refunded $${match.refundAmount}.`
            : `Dispute flagged (${match.disputeReason}): Invoiced $${match.totalInvoiced} vs ${match.acceptedQty} accepted units. Recommended payout: $${match.recommendedPayout}.`;

          briefingText = match.matched
            ? `Purchase Order ${poId} passed 3-way match. ${match.acceptedQty} accepted units verified. ${match.recommendedPayout} dollars released automatically on Solana.`
            : `Attention Accounts Payable. Purchase Order ${poId} is disputed due to ${match.disputeReason}. Supplier billed ${invoiced_qty} units for ${match.totalInvoiced} dollars, while warehouse accepted ${match.acceptedQty} units. ${firecrawl_verdict || ""} Recommended partial settlement is ${match.recommendedPayout} dollars.`;

          const invoiceHash = Array.from({ length: 32 }, () =>
            Math.floor(Math.random() * 256)
              .toString(16)
              .padStart(2, "0")
          ).join("");

          return {
            ...existing,
            status: match.status,
            dispute_reason: match.disputeReason,
            tx_signature: tx_signature || existing.tx_signature,
            invoice: {
              invoiced_qty: Number(invoiced_qty),
              invoiced_unit_price: Number(invoiced_unit_price),
              surcharge_amount: Number(surcharge_amount ?? 0),
              surcharge_source_url: surcharge_source_url || null,
              firecrawl_verdict: firecrawl_verdict || null,
              firecrawl_evidence: firecrawl_evidence || null,
              invoice_hash: invoiceHash,
              status: match.status,
              tx_signature: tx_signature || null,
            },
          };
        },
        {
          po_id: poId,
          actor_role: "Supplier",
          event_type: eventType,
          summary: matchSummary,
          voice_briefing_text: briefingText,
          tx_signature: tx_signature || null,
        }
      );

      if (!updated) {
        return NextResponse.json({ error: "PO not found" }, { status: 404 });
      }
      return NextResponse.json({ order: updated, briefingText });
    }

    if (body.action === "resolve_dispute") {
      const { approved_payout_amount, tx_signature } = body;
      const payout = Number(approved_payout_amount ?? 0);

      const updated = await updateOrderRecord(
        poId,
        (existing) => ({
          ...existing,
          status: payout > 0 ? "Settled" : "Refunded",
          tx_signature: tx_signature || existing.tx_signature,
          invoice: existing.invoice
            ? { ...existing.invoice, status: payout > 0 ? "Settled" : "Refunded" }
            : undefined,
        }),
        {
          po_id: poId,
          actor_role: "Buyer",
          event_type: "DISPUTE_RESOLVED",
          summary: `Buyer resolved dispute on PO #${poId}: approved $${payout} USDC payout.`,
          tx_signature: tx_signature || null,
        }
      );

      if (!updated) {
        return NextResponse.json({ error: "PO not found" }, { status: 404 });
      }
      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to update PO" }, { status: 500 });
  }
}
