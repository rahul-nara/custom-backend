import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LogLevel } from "@prisma/client";

/**
 * Dev-only: seed sample log entries so you can test Reports and Logs tabs.
 * Call: POST /api/admin/seed-logs (only runs when NODE_ENV !== "production")
 */
export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not available in production" }, { status: 403 });
  }

  try {
    const now = new Date();
    //const levels: LogLevel[] = ["INFO", "WARN", "ERROR"];
    const paths = ["/api/posts", "/api/pages", "/api/categories", "/api/admin/dashboard", "/"];
    const methods = ["GET", "POST", "GET", "GET", "GET"];

    const inserts = Array.from({ length: 30 }, (_, i) => {
      const pathIndex = i % paths.length;
      const status = i % 10 === 0 ? 500 : i % 5 === 0 ? 404 : 200;
      const level: LogLevel = status >= 500 ? "ERROR" : status >= 400 ? "WARN" : "INFO";
      const duration = 20 + Math.floor(Math.random() * 200);
      return prisma.log.create({
        data: {
          level,
          method: methods[pathIndex],
          path: paths[pathIndex],
          status,
          duration,
          timestamp: new Date(now.getTime() - i * 60_000),
          ip: "127.0.0.1",
          userId: null,
          metadata: null,
        },
      });
    });

    await prisma.$transaction(inserts);

    return NextResponse.json({
      ok: true,
      message: `Created ${inserts.length} sample log entries. Refresh Reports and Logs tabs.`,
    });
  } catch (err) {
    console.error("[POST /api/admin/seed-logs]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Seed failed" },
      { status: 500 }
    );
  }
}
