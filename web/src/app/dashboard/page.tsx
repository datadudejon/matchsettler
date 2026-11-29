import type { Metadata } from "next";
import { MatchSettlerDashboard } from "@/components/MatchSettlerDashboard";

export const metadata: Metadata = {
  title: "Dashboard | MatchSettler",
  description:
    "Create purchase orders, record warehouse goods received notes, verify freight surcharges via Firecrawl, and settle USDC invoices on Solana Devnet.",
};

export default function DashboardPage() {
  return <MatchSettlerDashboard />;
}
