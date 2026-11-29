import { NextRequest, NextResponse } from "next/server";

const POLLAR_KEY = process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY || "";
const HAS_LIVE_POLLAR_KEY =
  Boolean(POLLAR_KEY) && !POLLAR_KEY.includes("your_pollar_key");

function resolveOrigin(req: NextRequest): string {
  const param = req.nextUrl.searchParams.get("origin");
  if (param) {
    try {
      const parsed = new URL(param);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to request headers below
    }
  }
  const headerOrigin = req.headers.get("origin");
  if (headerOrigin) {
    try {
      const parsed = new URL(headerOrigin);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to request URL origin
    }
  }
  return req.nextUrl.origin;
}

export async function GET(req: NextRequest) {
  if (!HAS_LIVE_POLLAR_KEY) {
    return NextResponse.json({ authorized: false, reason: "MISSING_KEY" });
  }

  const origin = resolveOrigin(req);

  try {
    const res = await fetch("https://sdk.api.pollar.xyz/v3/applications/config", {
      method: "GET",
      headers: {
        "x-pollar-api-key": POLLAR_KEY,
        Origin: origin,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });

    const data = await res.json().catch(() => null);
    if (res.ok && data?.content) {
      return NextResponse.json({
        authorized: true,
        appConfig: data.content,
      });
    }

    return NextResponse.json({
      authorized: false,
      reason: data?.code || `HTTP_${res.status}`,
    });
  } catch {
    return NextResponse.json({
      authorized: false,
      reason: "POLLAR_UNREACHABLE",
    });
  }
}

