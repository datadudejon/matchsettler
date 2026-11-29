import { Connection, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";

export const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";

export const MATCHSETTLER_PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_MATCHSETTLER_PROGRAM_ID ||
    "91JbmFzCQd7MVdazN6BcS1aW4r844TaXyR9fDDzCgR4f"
);

export const DEVNET_USDC_MINT = new PublicKey(
  process.env.NEXT_PUBLIC_USDC_MINT ||
    "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
);

export function getConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, "confirmed");
}

export function derivePoPda(buyer: PublicKey, poId: number): [PublicKey, number] {
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setBigUint64(0, BigInt(poId), true);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("po"), buyer.toBuffer(), Buffer.from(buf)],
    MATCHSETTLER_PROGRAM_ID
  );
}

export function deriveVaultAta(poPda: PublicKey, mint: PublicKey = DEVNET_USDC_MINT): PublicKey {
  return getAssociatedTokenAddressSync(mint, poPda, true);
}

export interface ThreeWayMatchResult {
  matched: boolean;
  status: "Settled" | "Disputed";
  disputeReason: "None" | "QtyMismatch" | "PriceMismatch" | "SurchargeExceeded";
  acceptedQty: number;
  totalInvoiced: number;
  recommendedPayout: number;
  escrowAmount: number;
  refundAmount: number;
}

/**
 * Mirrors the exact deterministic 3-way match math enforced on-chain in programs/matchsettler/src/lib.rs.
 */
export function evaluateThreeWayMatch(params: {
  orderedQty: number;
  unitPrice: number;
  toleranceBps: number;
  maxSurcharge: number;
  receivedQty: number;
  damagedQty: number;
  invoicedQty: number;
  invoicedUnitPrice: number;
  surchargeAmount: number;
}): ThreeWayMatchResult {
  const escrowAmount = params.orderedQty * params.unitPrice + params.maxSurcharge;
  const acceptedQty = Math.max(0, params.receivedQty - params.damagedQty);
  const totalInvoiced =
    params.invoicedQty * params.invoicedUnitPrice + params.surchargeAmount;
  const recommendedPayout =
    acceptedQty * params.unitPrice +
    Math.min(params.surchargeAmount, params.maxSurcharge);

  if (params.surchargeAmount > params.maxSurcharge) {
    return {
      matched: false,
      status: "Disputed",
      disputeReason: "SurchargeExceeded",
      acceptedQty,
      totalInvoiced,
      recommendedPayout,
      escrowAmount,
      refundAmount: Math.max(0, escrowAmount - recommendedPayout),
    };
  }

  const qtyDiff = Math.abs(params.invoicedQty - acceptedQty);
  const maxQtyVariance = Math.floor((acceptedQty * params.toleranceBps) / 10_000);
  if (qtyDiff > maxQtyVariance) {
    return {
      matched: false,
      status: "Disputed",
      disputeReason: "QtyMismatch",
      acceptedQty,
      totalInvoiced,
      recommendedPayout,
      escrowAmount,
      refundAmount: Math.max(0, escrowAmount - recommendedPayout),
    };
  }

  const priceDiff = Math.abs(params.invoicedUnitPrice - params.unitPrice);
  const maxPriceVariance = Math.floor((params.unitPrice * params.toleranceBps) / 10_000);
  if (priceDiff > maxPriceVariance) {
    return {
      matched: false,
      status: "Disputed",
      disputeReason: "PriceMismatch",
      acceptedQty,
      totalInvoiced,
      recommendedPayout,
      escrowAmount,
      refundAmount: Math.max(0, escrowAmount - recommendedPayout),
    };
  }

  return {
    matched: true,
    status: "Settled",
    disputeReason: "None",
    acceptedQty,
    totalInvoiced,
    recommendedPayout: totalInvoiced,
    escrowAmount,
    refundAmount: Math.max(0, escrowAmount - totalInvoiced),
  };
}
