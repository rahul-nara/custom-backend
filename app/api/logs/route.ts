import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logsResponseSchema, logsSearchParamsSchema } from "@/lib/validations/logs";
import { LogLevel, Prisma } from "@prisma/client";

const LEVEL_MAP: Record<string, LogLevel> = {
  INFO: "INFO",
  WARN: "WARN",
  ERROR: "ERROR",
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = logsSearchParamsSchema.safeParse({
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      level: searchParams.get("level") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });

    const { page, pageSize, level, status } = parsed.success
      ? parsed.data
      : { page: 1, pageSize: 20, level: undefined, status: undefined };

    const match: Record<string, string | number> = {};
    if (level && LEVEL_MAP[level]) match.level = level;
    if (status !== undefined && !Number.isNaN(status)) match.status = status;

    const skip = (page - 1) * pageSize;
    const pipeline: unknown[] = [
      { $match: Object.keys(match).length ? match : { $expr: true } },
      {
        $facet: {
          rows: [
            { $sort: { timestamp: -1 } },
            { $skip: skip },
            { $limit: pageSize },
            {
              $project: {
                id: { $toString: "$_id" },
                level: 1,
                method: 1,
                path: 1,
                status: 1,
                duration: 1,
                timestamp: 1,
                ip: 1,
                userId: 1,
                metadata: 1,
              },
            },
          ],
          total: [{ $count: "count" }],
        },
      },
    ];

    const raw = await prisma.log.aggregateRaw({ pipeline: pipeline as Prisma.InputJsonValue[] });
    const arr = Array.isArray(raw) ? raw : [raw];
    const facet = (arr[0] as { rows?: unknown[]; total?: { count: number }[] }) ?? {};
    const rows = facet.rows ?? [];
    const count = facet.total?.[0]?.count ?? 0;

    const logs = rows.map((r) => {
      const doc = r as Record<string, unknown>;
      return {
      id: String(doc.id ?? doc._id ?? ""),
        level: doc.level,
        method: doc.method,
        path: doc.path,
        status: doc.status,
        duration: doc.duration,
        timestamp: doc.timestamp,
        ip: doc.ip,
        userId: doc.userId ?? null,
        metadata: doc.metadata ?? null,
      };
    });

    const payload = { logs, count };
    const validated = logsResponseSchema.parse(payload);
    return NextResponse.json(validated, { status: 200 });
  } catch (err) {
    console.error("[GET /api/logs]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch logs" },
      { status: 500 }
    );
  }
}
