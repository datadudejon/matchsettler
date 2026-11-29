# MatchSettler

Automated **3-Way Procurement Matching (PO / GRN / Invoice)** and **Instant Stablecoin Settlement** powered by **Solana**.

## Problem
Manufacturing and industrial procurement teams lose weeks manually reconciling **Purchase Orders (PO)**, **Goods Received Notes (GRN)**, and **Supplier Invoices** across siloed ERPs. Discrepancies freeze vendors and trap working capital in 45–90 day net terms.

## Solution & Architecture
MatchSettler locks PO terms and escrow funds in a **Solana Anchor PDA** and settles invoices in under a second when 3-way match tolerances pass:

1. **Solana Anchor Program (`programs/matchsettler/src/lib.rs`)**
   * `create_po`: Buyer locks USDC escrow (`ordered_qty * unit_price + max_surcharge`) in a Vault PDA.
   * `record_grn`: Warehouse inspector attests `received_qty`, `damaged_qty`, and `grn_hash` on-chain.
   * `submit_invoice_and_settle`: Runs deterministic 3-way match math (`tolerance_bps` & `max_surcharge`). Auto-settles on match or raises a structured `Disputed` event (`QtyMismatch`, `PriceMismatch`, `SurchargeExceeded`).
   * `resolve_dispute`: Buyer approves partial payout and reclaims the remainder.
2. **Pollar (`@pollar/react`)**: Social login (Google) and external Solana wallet support, gas-sponsored UX, and instant USDC payouts.
3. **Firecrawl (`firecrawl`)**: Live-scrapes freight/fuel-index or carrier URLs to verify whether claimed invoice surcharges are legitimate.
4. **ElevenLabs (`@elevenlabs/elevenlabs-js`)**: Generates spoken discrepancy & settlement briefings for Accounts Payable managers.
5. **Supabase**: Stores off-chain PO/GRN/Invoice records, Firecrawl evidence, and real-time audit logs (`supabase/schema.sql`).

## Solana Devnet Deployment
* **Network:** Solana Devnet (`https://api.devnet.solana.com`)
* **Program ID:** `91JbmFzCQd7MVdazN6BcS1aW4r844TaXyR9fDDzCgR4f` (Deployed on Solana Devnet)

## Pollar Integration & User Flow
1. **Onboarding:** Buyer, Warehouse Inspector, or Supplier signs in via **Pollar** (`Sign in with Google` or `Sign In With Solana`).
2. **PO Funding:** Buyer creates a PO and locks USDC into the Anchor Vault PDA.
3. **Receiving & Invoicing:** Warehouse logs the GRN; Supplier verifies any freight surcharge with **Firecrawl** and submits the invoice.
4. **Settlement:** Matched POs auto-settle on-chain; disputed POs trigger an **ElevenLabs** voice briefing and resolve via `sendPayment` / `resolve_dispute`.

## Local Setup
```bash
# 1. Copy environment variables
cp .env.example web/.env.local

# 2. Install web dependencies & run dev server
cd web
npm install
npm run dev
```

## Deploying the Anchor Program (Solana Playground)
1. Open [Solana Playground](https://beta.solpg.io/) and create a new Anchor project.
2. Paste `programs/matchsettler/src/lib.rs` into `src/lib.rs`.
3. Click **Build** and **Deploy** to **Devnet**.
4. Copy the deployed Program ID into `Anchor.toml`, `web/.env.local` (`NEXT_PUBLIC_MATCHSETTLER_PROGRAM_ID`), and `README.md`.
