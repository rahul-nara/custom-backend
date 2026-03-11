import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AffiliateConversion from "@/models/affiliateConversion";

/**
 * GET /api/admin/affiliate/conversions
 * Query: page, limit, click_id, status
 */
export async function GET(request: Request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") ?? "50", 10) || 50)
    );
    const clickId = searchParams.get("click_id") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const filter: { clickId?: string; status?: string } = {};
    if (clickId) filter.clickId = clickId;
    if (status) filter.status = status;

    const [conversions, total] = await Promise.all([
      AffiliateConversion.find(Object.keys(filter).length ? filter : {})
        .sort({ postbackAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AffiliateConversion.countDocuments(Object.keys(filter).length ? filter : {}),
    ]);

    return NextResponse.json({
      conversions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
