import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notificationsResponseSchema } from "@/lib/validations/notifications";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? String(DEFAULT_PAGE), 10) || DEFAULT_PAGE);
    const pageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, parseInt(searchParams.get("pageSize") ?? String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
    );

    const skip = (page - 1) * pageSize;
    const pipeline = [
      {
        $facet: {
          rows: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: pageSize },
            {
              $project: {
                id: { $toString: "$_id" },
                type: 1,
                message: 1,
                severity: 1,
                isRead: 1,
                createdAt: 1,
              },
            },
          ],
          total: [{ $count: "count" }],
        },
      },
    ];

    const raw = await prisma.notification.aggregateRaw({ pipeline });
    const arr = Array.isArray(raw) ? raw : [raw];
    const facet = (arr[0] as { rows?: unknown[]; total?: { count: number }[] }) ?? {};
    const rows = facet.rows ?? [];
    const count = facet.total?.[0]?.count ?? 0;

    const notifications = rows.map((r) => {
      const doc = r as Record<string, unknown>;
      return {
        id: String(doc.id ?? doc._id ?? ""),
        type: doc.type,
        message: doc.message,
        severity: doc.severity,
        isRead: doc.isRead,
        createdAt: doc.createdAt,
      };
    });

    const payload = { notifications, count };
    const validated = notificationsResponseSchema.parse(payload);
    return NextResponse.json(validated, { status: 200 });
  } catch (err) {
    console.error("[GET /api/notifications]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}
