import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AffiliateClick from "@/models/affiliateClick";
import { randomUUID } from "crypto";

const ALLOWED_REDIRECT_PROTOCOLS = ["https:", "http:"];

function isValidRedirectUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return ALLOWED_REDIRECT_PROTOCOLS.includes(u.protocol);
  } catch {
    return false;
  }
}

function appendParams(url: string, params: Record<string, string>): string {
  const u = new URL(url);
  Object.entries(params).forEach(([key, value]) => {
    if (value) u.searchParams.set(key, value);
  });
  return u.toString();
}

/**
 * GET /api/affiliate/click
 * Query: to (required, URL-encoded offer URL), sub1, sub2, sub3 (optional traffic source params)
 * 1. Generates unique click_id
 * 2. Saves click to DB (offerUrl, sub1–sub3, ip, userAgent, referer)
 * 3. Redirects to offer URL with click_id (and optionally sub1–sub3) appended so merchant can postback
 */
export async function GET(request: Request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const to = searchParams.get("to");
    const sub1 = searchParams.get("sub1") ?? undefined;
    const sub2 = searchParams.get("sub2") ?? undefined;
    const sub3 = searchParams.get("sub3") ?? undefined;

    if (!to || typeof to !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid 'to' parameter (offer URL)" },
        { status: 400 }
      );
    }

    const decodedTo = decodeURIComponent(to.trim());
    if (!isValidRedirectUrl(decodedTo)) {
      return NextResponse.json(
        { error: "Invalid or disallowed redirect URL" },
        { status: 400 }
      );
    }

    const clickId = randomUUID();
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      null;
    const userAgent = request.headers.get("user-agent") ?? null;
    const referer = request.headers.get("referer") ?? null;

    await AffiliateClick.create({
      clickId,
      offerUrl: decodedTo,
      sub1: sub1 || undefined,
      sub2: sub2 || undefined,
      sub3: sub3 || undefined,
      ip,
      userAgent,
      referer,
    });

    const redirectParams: Record<string, string> = { click_id: clickId };
    if (sub1) redirectParams.sub1 = sub1;
    if (sub2) redirectParams.sub2 = sub2;
    if (sub3) redirectParams.sub3 = sub3;

    const redirectUrl = appendParams(decodedTo, redirectParams);
    return NextResponse.redirect(redirectUrl, 302);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
