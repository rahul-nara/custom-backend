import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { reportsResponseSchema } from "@/lib/validations/reports";

type FacetResult = {
  totals?: { total: number }[];
  success?: { count: number }[];
  p95?: { p95?: number[] }[];
  topSlow?: { _id: string; avgDuration: number; count: number }[];
};

function parseFacet(raw: unknown): FacetResult {
  const arr = Array.isArray(raw) ? raw : [raw];
  return (arr[0] as FacetResult) ?? {};
}

export async function GET() {
  try {
    // Pipeline without $percentile (works on MongoDB 5+)
    const pipelineNoP95 = [
      {
        $facet: {
          totals: [{ $count: "total" }],
          success: [
            { $match: { status: { $gte: 200, $lt: 300 } } },
            { $count: "count" },
          ],
          p95: [{ $group: { _id: null, p95: { $avg: "$duration" } } }],
          topSlow: [
            { $group: { _id: "$path", avgDuration: { $avg: "$duration" }, count: { $sum: 1 } } },
            { $sort: { avgDuration: -1 } },
            { $limit: 5 },
          ],
        },
      },
    ];

    // Try with $percentile first (MongoDB 7.0+), fallback to pipeline above
    let raw: unknown;
    try {
      const pipelineWithP95 = [
        {
          $facet: {
            totals: [{ $count: "total" }],
            success: [
              { $match: { status: { $gte: 200, $lt: 300 } } },
              { $count: "count" },
            ],
            p95: [
              {
                $group: {
                  _id: null,
                  p95: {
                    $percentile: {
                      input: "$duration",
                      p: [0.95],
                      method: "approximate",
                    },
                  },
                },
              },
            ],
            topSlow: [
              { $group: { _id: "$path", avgDuration: { $avg: "$duration" }, count: { $sum: 1 } } },
              { $sort: { avgDuration: -1 } },
              { $limit: 5 },
            ],
          },
        },
      ];
      raw = await prisma.log.aggregateRaw({ pipeline: pipelineWithP95 });
    } catch {
      raw = await prisma.log.aggregateRaw({ pipeline: pipelineNoP95 });
    }

    const facet = parseFacet(raw);

    const total = facet.totals?.[0]?.total ?? 0;
    const successCount = facet.success?.[0]?.count ?? 0;
    const successRate = total > 0 ? (successCount / total) * 100 : 0;

    const p95Val = facet.p95?.[0]?.p95;
    const p95LatencyMs =
      Array.isArray(p95Val) && p95Val.length > 0 && typeof p95Val[0] === "number"
        ? p95Val[0]
        : typeof p95Val === "number"
          ? p95Val
          : 0;

    const top5Raw = facet.topSlow ?? [];
    const top5SlowestEndpoints = Array.from({ length: 5 }, (_, i) => {
      const row = top5Raw[i];
      return {
        path: row?._id ?? "",
        avgDuration: row?.avgDuration ?? 0,
        count: row?.count ?? 0,
      };
    });

    const payload = {
      successRate: Math.round(successRate * 100) / 100,
      p95LatencyMs: Math.round(Number(p95LatencyMs) * 100) / 100,
      top5SlowestEndpoints,
    };

    const validated = reportsResponseSchema.parse(payload);
    return NextResponse.json(validated, { status: 200 });
  } catch (err) {
    console.error("[GET /api/reports]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate reports" },
      { status: 500 }
    );
  }
}
