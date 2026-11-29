# MatchSettler UI design specification

## Design direction: industrial ledger and on-chain clearinghouse

MatchSettler handles B2B purchase orders, receiving dock counts, carrier freight checks, and Solana USDC payouts. The interface uses a dark institutional ledger layout with `1px` hairline borders and tabular monospace figures.

## Web3 design sources

| Source | Patterns applied | Why it fits MatchSettler |
|---|---|---|
| `squads.so` | Dark slate surfaces (`#0A0A0A` to `#121212`), greyscale framing, sparing emerald status pills, strict role labels | Fits multi-party escrow custody across buyer, warehouse inspector, and supplier |
| `spherepay.co` | Step-by-step stablecoin payout progression, plain USD/USDC formatting, operational CTAs alongside protocol proof | Explains USDC settlement to finance teams without obscuring on-chain state |
| `bridge.xyz` | Institutional clearing layout, separated summary metrics and execution controls | Keeps commercial invoice math readable next to Solana account details |
| `helius.dev` | Telemetry strip with live status dot, terminal formula block on the landing page, `1px` hairline cards | Presents the Devnet Anchor program ID, tolerance checks, and Firecrawl evidence |
| `tempo.xyz` | Multi-stage settlement pipeline (`PO` -> `GRN` -> `Invoice` -> `USDC`) and sub-second finality vs 60-day net terms | Shows the 3-way match flow at a glance |
| `jup.ag` | Non-pure-black canvas (`#07090D`), `JetBrains Mono` + `tabular-nums` alignment for quantities, prices, and hashes | Prevents numeric jitter in USDC totals, basis points, and PDA strings |

## Color tokens

Defined in `web/src/app/globals.css`:

- `--bg-canvas`: `#07090D` (root background)
- `--bg-surface`: `#0D1117` (cards, forms, purchase order containers)
- `--bg-elevated`: `#131922` (nested comparison cells, interactive controls)
- `--bg-inset`: `#090C11` (form inputs, formula block, Firecrawl evidence panel)
- `--border-hairline`: `rgba(148, 163, 184, 0.14)` (`1px` card and divider borders)
- `--border-strong`: `rgba(148, 163, 184, 0.28)` (active input focus and hover borders)
- `--text-primary`: `#F8FAFC` (headings, primary metrics, item names)
- `--text-secondary`: `#94A3B8` (descriptions, form labels)
- `--text-muted`: `#64748B` (timestamps, secondary metadata)
- `--accent-settle`: `#10B981` (primary actions, `Settled` status, escrow lock)
- `--accent-solana`: `#14F195` (live Devnet indicator dot only)
- `--accent-grn`: `#38BDF8` (`GrnRecorded` status, warehouse actions, ElevenLabs audio control)
- `--accent-dispute`: `#F59E0B` (`Disputed` status, Firecrawl alerts, partial settlement action)
- `--accent-danger`: `#FB7185` (disconnect control, error states)

## Typography

Configured via `next/font/google` in `web/src/app/layout.tsx`:

- `Geist` (`--font-geist-sans`): body text, form labels, and tight-tracked headings.
- `JetBrains_Mono` (`--font-geist-mono`): Solana addresses, PDAs, transaction signatures, PO numbers, USDC figures, basis points, and timestamps with `font-variant-numeric: tabular-nums`.

## Route architecture

- `/` (`web/src/app/page.tsx`): Product overview for hackathon judges, procurement teams, and partners. Includes an interactive settlement trace backed by `evaluateThreeWayMatch` in `web/src/lib/solana.ts`, Devnet telemetry strip, 3-role workflow breakdown, deterministic tolerance math card, 5-tool stack grid, and direct CTAs to `/dashboard`.
- `/dashboard` (`web/src/app/dashboard/page.tsx`): Full interactive workspace (`MatchSettlerDashboard`) sharing `<PollarShell>`, `<SiteHeader />`, and `<SiteFooter />` from `layout.tsx` so Google/Solana wallet state persists across routes.
- Responsive targets: `1440px` desktop and `390px` mobile. Mobile fixes include a 3-column segmented role switcher, `grid-cols-1 sm:grid-cols-3` PO comparison cells, truncated PDA strings with copy controls, and stacked header actions with zero horizontal overflow.
