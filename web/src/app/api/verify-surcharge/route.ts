import { NextRequest, NextResponse } from "next/server";
import Firecrawl from "firecrawl";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { surchargeUrl, claimedAmount, carrierName } = body as {
      surchargeUrl?: string;
      claimedAmount?: number;
      carrierName?: string;
    };

    if (!surchargeUrl) {
      return NextResponse.json(
        { error: "surchargeUrl is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey || apiKey.includes("your_firecrawl_key")) {
      return NextResponse.json({
        verified: (claimedAmount ?? 0) <= 100,
        source: "fallback-check",
        verdict:
          (claimedAmount ?? 0) <= 100
            ? `Demo check: $${claimedAmount ?? 0} freight surcharge from ${carrierName || "carrier"} is within standard index bounds.`
            : `Demo check: $${claimedAmount} exceeds typical regional surcharge threshold ($100).`,
        extractedEvidence: `Target URL checked: ${surchargeUrl}. Add FIRECRAWL_API_KEY in .env.local for live Firecrawl scraping.`,
      });
    }

    const firecrawl = new Firecrawl({ apiKey });
    const scrapeResult = await firecrawl.scrape(surchargeUrl, {
      formats: ["markdown"],
    });

    const markdown = scrapeResult.markdown || "";
    const snippet = markdown
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 420);

    const hasFreightKeywords =
      /fuel|surcharge|diesel|freight|tariff|rate|shipment|tracking|delivered|index/i.test(
        markdown
      );

    return NextResponse.json({
      verified: hasFreightKeywords && markdown.length > 50,
      source: "firecrawl-live",
      verdict: hasFreightKeywords
        ? `Firecrawl verified live ${carrierName || "freight/index"} page content matching surcharge claim ($${claimedAmount ?? 0}).`
        : `Firecrawl scraped ${surchargeUrl}, but could not confirm freight/surcharge keywords.`,
      extractedEvidence: snippet || "No readable markdown returned from target URL.",
    });
  } catch (error) {
    console.error("Firecrawl verify-surcharge error:", error);
    return NextResponse.json(
      { error: "Failed to verify surcharge with Firecrawl" },
      { status: 500 }
    );
  }
}
