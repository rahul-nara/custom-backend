"use client";

import { useReports } from "@/lib/hooks";

export default function ReportsTab() {
  const { data, isLoading, error } = useReports();

  if (isLoading) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-semibold mb-4">Reports</h1>
        <p className="text-gray-600">Loading reports…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-semibold mb-4">Reports</h1>
        <p className="text-red-600">{error.message}</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Reports</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
        <div className="rounded-lg border border-gray-200 bg-card p-4 bg-white">
          <p className="text-sm text-muted-foreground">Success rate</p>
          <p className="text-2xl font-semibold">{data.successRate.toFixed(2)}%</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-card p-4 bg-white">
          <p className="text-sm text-muted-foreground">P95 latency</p>
          <p className="text-2xl font-semibold">{data.p95LatencyMs.toFixed(2)} ms</p>
        </div>
      </div>
      <div className="rounded-lg border border-gray-200 bg-card p-4 bg-white">
        <p className="text-sm font-medium text-muted-foreground mb-3">Top 5 slowest endpoints</p>
        <ul className="space-y-2">
          {data.top5SlowestEndpoints.length === 0 ? (
            <li className="text-sm text-muted-foreground">No endpoint data yet.</li>
          ) : (
            data.top5SlowestEndpoints.map((row, i) => (
              <li key={i} className="flex justify-between text-sm">
                <span className="font-mono truncate max-w-[60%]" title={row.path}>
                  {row.path || "—"}
                </span>
                <span className="text-muted-foreground">
                  {row.avgDuration.toFixed(0)} ms ({row.count} req)
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
