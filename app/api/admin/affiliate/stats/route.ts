import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AffiliateClick from "@/models/affiliateClick";
import AffiliateConversion from "@/models/affiliateConversion";

/**
 * GET /api/admin/affiliate/stats
 * Returns aggregate counts and payout for affiliate tracking.
 */
export async function GET() {
  try {
    await dbConnect();

    const [clicksCount, conversionsCount, totalPayoutResult, recentClicksAgg] =
      await Promise.all([
        AffiliateClick.countDocuments(),
        AffiliateConversion.countDocuments(),
        AffiliateConversion.aggregate([
          { $match: { status: "approved" } },
          { $group: { _id: null, total: { $sum: "$payout" } } },
        ]),
        AffiliateClick.aggregate([
          { $sort: { createdAt: -1 } },
          { $limit: 20 },
          {
            $lookup: {
              from: "affiliateconversions",
              localField: "clickId",
              foreignField: "clickId",
              as: "conversions",
            },
          },
          {
            $addFields: {
              _count: { conversions: { $size: "$conversions" } },
            },
          },
          {
            $project: {
              clickId: 1,
              offerUrl: 1,
              sub1: 1,
              sub2: 1,
              sub3: 1,
              ip: 1,
              createdAt: 1,
              _count: 1,
            },
          },
        ]),
      ]);

    const totalPayout = totalPayoutResult[0]?.total ?? 0;

    return NextResponse.json({
      clicksCount,
      conversionsCount,
      totalPayout,
      recentClicks: recentClicksAgg,
    });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
