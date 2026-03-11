import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AffiliateClick from "@/models/affiliateClick";
import AffiliateConversion from "@/models/affiliateConversion";

const POSTBACK_SECRET = process.env.AFFILIATE_POSTBACK_SECRET;

/**
 * GET/POST /api/affiliate/postback
 * Params: click_id (required), payout (optional), currency (optional), status (optional), optional secret=
 * Any extra query/body params can be stored in customData.
 * If AFFILIATE_POSTBACK_SECRET is set, request must include secret= with same value (or header X-Postback-Secret).
 */
function getPostbackParams(request: Request): Record<string, string> {
  const { searchParams } = new URL(request.url);
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

export async function GET(request: Request) {
  return handlePostback(request);
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // optional body
  }
  const searchParams = new URL(request.url).searchParams;
  const params: Record<string, string> = {};
  searchParams.forEach((v, k) => {
    params[k] = v;
  });
  Object.entries(body).forEach(([k, v]) => {
    if (typeof v === "string") params[k] = v;
    else if (v != null) params[k] = String(v);
  });
  return handlePostback(request, params);
}

async function handlePostback(
  request: Request,
  overrideParams?: Record<string, string>
) {
  try {
    await dbConnect();

    const raw = getPostbackParams(request);
    const params = overrideParams ?? raw;

    const clickId = params.click_id;
    if (!clickId) {
      return NextResponse.json(
        { error: "Missing click_id", ok: false },
        { status: 400 }
      );
    }

    if (POSTBACK_SECRET) {
      const secret =
        params.secret ??
        request.headers.get("x-postback-secret") ??
        request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
      if (secret !== POSTBACK_SECRET) {
        return NextResponse.json(
          { error: "Invalid or missing postback secret", ok: false },
          { status: 401 }
        );
      }
    }

    const payout = parseFloat(params.payout ?? "0");
    const currency = (params.currency ?? "USD").slice(0, 10);
    const status = (params.status ?? "approved").slice(0, 50);

    const known = new Set([
      "click_id",
      "payout",
      "currency",
      "status",
      "secret",
    ]);
    const customData: Record<string, string> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (!known.has(k) && v) customData[k] = v;
    });

    const click = await AffiliateClick.findOne({ clickId }).lean();
    if (!click) {
      return NextResponse.json(
        { error: "Click not found", ok: false },
        { status: 404 }
      );
    }

    await AffiliateConversion.create({
      clickId,
      payout: Number.isNaN(payout) ? 0 : payout,
      currency,
      status,
      customData: Object.keys(customData).length ? customData : undefined,
    });

    return NextResponse.json({ ok: true, click_id: clickId });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message, ok: false },
      { status: 500 }
    );
  }
}
