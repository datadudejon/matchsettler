import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project") &&
    !supabaseAnonKey.includes("your_supabase")
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

export interface PurchaseOrderRecord {
  id: string;
  po_id: number;
  po_pda: string;
  buyer_wallet: string;
  supplier_wallet: string;
  inspector_wallet: string;
  item_name: string;
  ordered_qty: number;
  unit_price: number;
  tolerance_bps: number;
  max_surcharge: number;
  status: "Funded" | "GrnRecorded" | "Settled" | "Disputed" | "Refunded";
  dispute_reason: string;
  tx_signature: string | null;
  created_at: string;
  grn?: {
    received_qty: number;
    damaged_qty: number;
    grn_hash: string;
    notes: string;
    tx_signature: string | null;
  };
  invoice?: {
    invoiced_qty: number;
    invoiced_unit_price: number;
    surcharge_amount: number;
    surcharge_source_url: string | null;
    firecrawl_verdict: string | null;
    firecrawl_evidence: string | null;
    invoice_hash: string;
    status: string;
    tx_signature: string | null;
  };
}

export interface AuditEventRecord {
  id: string;
  po_id: number;
  actor_role: "Buyer" | "Warehouse" | "Supplier" | "System";
  event_type: string;
  summary: string;
  voice_briefing_text?: string | null;
  tx_signature?: string | null;
  created_at: string;
}
