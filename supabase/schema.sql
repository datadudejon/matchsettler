-- MatchSettler Supabase Schema
-- Run this in your Supabase SQL Editor

create table if not exists purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_id bigint unique not null,
  po_pda text not null,
  buyer_wallet text not null,
  supplier_wallet text not null,
  inspector_wallet text not null,
  item_name text not null,
  ordered_qty integer not null,
  unit_price numeric not null,
  tolerance_bps integer not null default 200,
  max_surcharge numeric not null default 0,
  status text not null default 'Funded',
  dispute_reason text default 'None',
  tx_signature text,
  created_at timestamptz not null default now()
);

create table if not exists grn_records (
  id uuid primary key default gen_random_uuid(),
  po_id bigint not null references purchase_orders(po_id) on delete cascade,
  received_qty integer not null,
  damaged_qty integer not null default 0,
  grn_hash text not null,
  notes text,
  tx_signature text,
  created_at timestamptz not null default now()
);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  po_id bigint not null references purchase_orders(po_id) on delete cascade,
  invoiced_qty integer not null,
  invoiced_unit_price numeric not null,
  surcharge_amount numeric not null default 0,
  surcharge_source_url text,
  firecrawl_verdict text,
  firecrawl_evidence text,
  invoice_hash text not null,
  status text not null,
  tx_signature text,
  created_at timestamptz not null default now()
);

create table if not exists audit_events (
  id uuid primary key default gen_random_uuid(),
  po_id bigint not null references purchase_orders(po_id) on delete cascade,
  actor_role text not null,
  event_type text not null,
  summary text not null,
  voice_briefing_text text,
  tx_signature text,
  created_at timestamptz not null default now()
);
