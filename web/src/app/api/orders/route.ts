import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { derivePoPda } from "@/lib/solana";
import { listOrders, saveNewOrder } from "@/lib/store";
import { PurchaseOrderRecord } from "@/lib/supabase";

export async function GET() {
  const data = await listOrders();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      po_id,
      buyer_wallet,
      supplier_wallet,
      inspector_wallet,
      item_name,
      ordered_qty,
      unit_price,
      tolerance_bps,
      max_surcharge,
      tx_signature,
    } = body;

    let poPda = "11111111111111111111111111111111";
    try {
      const [pda] = derivePoPda(new PublicKey(buyer_wallet), Number(po_id));
      poPda = pda.toBase58();
    } catch {
      // Allow demo wallets that are not base58 in local test mode
    }

    const record: PurchaseOrderRecord = {
      id: `po-${po_id}-${Date.now()}`,
      po_id: Number(po_id),
      po_pda: poPda,
      buyer_wallet,
      supplier_wallet,
      inspector_wallet,
      item_name,
      ordered_qty: Number(ordered_qty),
      unit_price: Number(unit_price),
      tolerance_bps: Number(tolerance_bps ?? 200),
      max_surcharge: Number(max_surcharge ?? 0),
      status: "Funded",
      dispute_reason: "None",
      tx_signature: tx_signature || null,
      created_at: new Date().toISOString(),
    };

    await saveNewOrder(record);
    return NextResponse.json({ order: record }, { status: 201 });
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json({ error: "Failed to create PO" }, { status: 500 });
  }
}
