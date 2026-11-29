import {
  supabase,
  isSupabaseConfigured,
  PurchaseOrderRecord,
  AuditEventRecord,
} from "./supabase";

// Seeded fallback store so the app works immediately without external DB credentials.
const globalForStore = globalThis as unknown as {
  __matchsettlerOrders?: PurchaseOrderRecord[];
  __matchsettlerEvents?: AuditEventRecord[];
};

function initFallbackStore() {
  if (!globalForStore.__matchsettlerOrders) {
    globalForStore.__matchsettlerOrders = [
      {
        id: "demo-po-1041",
        po_id: 1041,
        po_pda: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
        buyer_wallet: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
        supplier_wallet: "5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1",
        inspector_wallet: "3Kzh9qAqVWQhEsfQz7zEQL1EuSx5tyNLNSL2xS5x1234",
        item_name: "CNC Precision Bearings (SKF-6205-2RS)",
        ordered_qty: 100,
        unit_price: 25,
        tolerance_bps: 200,
        max_surcharge: 75,
        status: "GrnRecorded",
        dispute_reason: "None",
        tx_signature: "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW",
        created_at: new Date(Date.now() - 3600_000).toISOString(),
        grn: {
          received_qty: 92,
          damaged_qty: 2,
          grn_hash: "8f4e2a91c0b3d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2",
          notes: "92 units arrived on Pallet #4; 2 units had cracked seals.",
          tx_signature: "3n9w2NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW",
        },
      },
      {
        id: "demo-po-1040",
        po_id: 1040,
        po_pda: "4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi",
        buyer_wallet: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
        supplier_wallet: "5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1",
        inspector_wallet: "3Kzh9qAqVWQhEsfQz7zEQL1EuSx5tyNLNSL2xS5x1234",
        item_name: "6061-T6 Aluminum Extrusion Bars (2m)",
        ordered_qty: 50,
        unit_price: 40,
        tolerance_bps: 200,
        max_surcharge: 100,
        status: "Settled",
        dispute_reason: "None",
        tx_signature: "2xM8v8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW",
        created_at: new Date(Date.now() - 7200_000).toISOString(),
        grn: {
          received_qty: 50,
          damaged_qty: 0,
          grn_hash: "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
          notes: "All 50 bars passed ultrasonic thickness check.",
          tx_signature: "4kP1v8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW",
        },
        invoice: {
          invoiced_qty: 50,
          invoiced_unit_price: 40,
          surcharge_amount: 45,
          surcharge_source_url: "https://www.eia.gov/petroleum/gasdiesel/",
          firecrawl_verdict: "Verified within EIA diesel surcharge index",
          firecrawl_evidence: "US On-Highway Diesel Fuel Index confirms regional freight surcharge.",
          invoice_hash: "9z8y7x6w5v4u3t2s1r0q9p8o7n6m5l4k3j2i1h0g9f8e7d6c5b4a3z2y1x0w9v8u",
          status: "Settled",
          tx_signature: "6tR9v8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW",
        },
      },
    ];
  }

  if (!globalForStore.__matchsettlerEvents) {
    globalForStore.__matchsettlerEvents = [
      {
        id: "evt-1",
        po_id: 1041,
        actor_role: "Warehouse",
        event_type: "GRN_RECORDED",
        summary: "Warehouse logged 92 received, 2 damaged (90 accepted vs 100 ordered).",
        created_at: new Date(Date.now() - 1800_000).toISOString(),
      },
      {
        id: "evt-2",
        po_id: 1040,
        actor_role: "System",
        event_type: "AUTO_SETTLED",
        summary: "3-Way Match passed within 2% tolerance. Released $2,045 USDC to supplier; refunded $55.",
        created_at: new Date(Date.now() - 5400_000).toISOString(),
      },
    ];
  }
}

export async function listOrders(): Promise<{
  orders: PurchaseOrderRecord[];
  events: AuditEventRecord[];
  source: "supabase" | "demo-memory";
}> {
  if (isSupabaseConfigured && supabase) {
    const [
      { data: pos, error: posError },
      { data: grns },
      { data: invs },
      { data: evts },
    ] = await Promise.all([
      supabase.from("purchase_orders").select("*").order("created_at", { ascending: false }),
      supabase.from("grn_records").select("*"),
      supabase.from("invoices").select("*"),
      supabase.from("audit_events").select("*").order("created_at", { ascending: false }).limit(30),
    ]);

    if (!posError && pos) {
      const orders: PurchaseOrderRecord[] = pos.map((po) => ({
        ...po,
        grn: grns?.find((g) => g.po_id === po.po_id),
        invoice: invs?.find((i) => i.po_id === po.po_id),
      }));
      return {
        orders,
        events: (evts as AuditEventRecord[]) || [],
        source: "supabase",
      };
    }
    if (posError) {
      console.warn("Supabase listOrders fallback to demo-memory:", posError.message);
    }
  }

  initFallbackStore();
  return {
    orders: globalForStore.__matchsettlerOrders!,
    events: globalForStore.__matchsettlerEvents!,
    source: "demo-memory",
  };
}

export async function saveNewOrder(order: PurchaseOrderRecord): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error: insertError } = await supabase.from("purchase_orders").insert({
      po_id: order.po_id,
      po_pda: order.po_pda,
      buyer_wallet: order.buyer_wallet,
      supplier_wallet: order.supplier_wallet,
      inspector_wallet: order.inspector_wallet,
      item_name: order.item_name,
      ordered_qty: order.ordered_qty,
      unit_price: order.unit_price,
      tolerance_bps: order.tolerance_bps,
      max_surcharge: order.max_surcharge,
      status: order.status,
      dispute_reason: order.dispute_reason,
      tx_signature: order.tx_signature,
    });
    if (!insertError) {
      await supabase.from("audit_events").insert({
        po_id: order.po_id,
        actor_role: "Buyer",
        event_type: "PO_CREATED",
        summary: `Created PO #${order.po_id} for ${order.ordered_qty}x ${order.item_name} ($${order.ordered_qty * order.unit_price + order.max_surcharge} escrowed).`,
        tx_signature: order.tx_signature,
      });
      return;
    }
    console.warn("Supabase saveNewOrder fallback to demo-memory:", insertError.message);
  }

  initFallbackStore();
  globalForStore.__matchsettlerOrders!.unshift(order);
  globalForStore.__matchsettlerEvents!.unshift({
    id: `evt-${Date.now()}`,
    po_id: order.po_id,
    actor_role: "Buyer",
    event_type: "PO_CREATED",
    summary: `Created PO #${order.po_id} for ${order.ordered_qty}x ${order.item_name} ($${order.ordered_qty * order.unit_price + order.max_surcharge} escrowed).`,
    tx_signature: order.tx_signature,
    created_at: new Date().toISOString(),
  });
}

export async function updateOrderRecord(
  poId: number,
  updater: (existing: PurchaseOrderRecord) => PurchaseOrderRecord,
  event: Omit<AuditEventRecord, "id" | "created_at">
): Promise<PurchaseOrderRecord | null> {
  if (isSupabaseConfigured && supabase) {
    const { data: existing, error: fetchError } = await supabase
      .from("purchase_orders")
      .select("*")
      .eq("po_id", poId)
      .single();
    if (!fetchError && existing) {
      const updated = updater(existing as PurchaseOrderRecord);
      const { error: updateError } = await supabase
        .from("purchase_orders")
        .update({
          status: updated.status,
          dispute_reason: updated.dispute_reason,
          tx_signature: updated.tx_signature,
        })
        .eq("po_id", poId);

      if (!updateError) {
        if (updated.grn && event.event_type === "GRN_RECORDED") {
          await supabase.from("grn_records").insert({
            po_id: poId,
            ...updated.grn,
          });
        }
        if (updated.invoice && (event.event_type === "AUTO_SETTLED" || event.event_type === "DISPUTE_RAISED")) {
          await supabase.from("invoices").insert({
            po_id: poId,
            ...updated.invoice,
          });
        }
        await supabase.from("audit_events").insert(event);
        return updated;
      }
      console.warn("Supabase updateOrderRecord fallback to demo-memory:", updateError.message);
    } else if (fetchError) {
      console.warn("Supabase updateOrderRecord fetch fallback to demo-memory:", fetchError.message);
    }
  }

  initFallbackStore();
  const idx = globalForStore.__matchsettlerOrders!.findIndex((o) => o.po_id === poId);
  if (idx === -1) return null;

  const updated = updater(globalForStore.__matchsettlerOrders![idx]);
  globalForStore.__matchsettlerOrders![idx] = updated;
  globalForStore.__matchsettlerEvents!.unshift({
    ...event,
    id: `evt-${Date.now()}`,
    created_at: new Date().toISOString(),
  });
  return updated;
}
