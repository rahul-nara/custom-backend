import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AffiliateClick from "@/models/affiliateClick";

const SORT_FIELDS = ["createdAt", "offerUrl", "clickId", "sub1", "sub2", "sub3"] as const;
type SortField = (typeof SORT_FIELDS)[number];

function isSortField(s: string): s is SortField {
  return SORT_FIELDS.includes(s as SortField);
}

/**
 * GET /api/admin/affiliate/clicks
 * Query: page, limit, search, sub1, sub2, sub3, sortBy, sortOrder
 */
export async function GET(request: Request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10) || 20)
    );
    const search = searchParams.get("search")?.trim() ?? undefined;
    const sub1 = searchParams.get("sub1")?.trim() || undefined;
    const sub2 = searchParams.get("sub2")?.trim() || undefined;
    const sub3 = searchParams.get("sub3")?.trim() || undefined;
    const sortBy = isSortField(searchParams.get("sortBy") ?? "")
      ? searchParams.get("sortBy")!
      : "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;

    const match: Record<string, unknown> = {};
    if (sub1) match.sub1 = sub1;
    if (sub2) match.sub2 = sub2;
    if (sub3) match.sub3 = sub3;
    if (search) {
      match.$or = [
        { clickId: { $regex: search, $options: "i" } },
        { offerUrl: { $regex: search, $options: "i" } },
      ];
    }

    const pipeline: Record<string, unknown>[] = [];
    if (Object.keys(match).length) pipeline.push({ $match: match });

    const countResult = await AffiliateClick.aggregate([
      ...pipeline,
      { $count: "total" },
    ]);
    const total = countResult[0]?.total ?? 0;

    const sortStage: Record<string, 1 | -1> = { [sortBy]: sortOrder };
    const clicks = await AffiliateClick.aggregate([
      ...pipeline,
      { $sort: sortStage },
      { $skip: (page - 1) * limit },
      { $limit: limit },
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
          conversions: 0,
        },
      },
    ]);

    return NextResponse.json({
      clicks,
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
