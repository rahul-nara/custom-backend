"use client";

import { useLogsInfinite } from "@/lib/hooks";
import { useRef, useEffect, useState } from "react";

const PAGE_SIZE = 20;

export default function LogsTab() {
  const [level, setLevel] = useState<"INFO" | "WARN" | "ERROR" | "">("");
  const [status, setStatus] = useState<string>("");

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useLogsInfinite({
    pageSize: PAGE_SIZE,
    level: level || undefined,
    status: status === "" ? undefined : Number(status),
  });

  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) fetchNextPage();
      },
      { rootMargin: "100px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Logs</h1>
      <p className="text-gray-600 mb-4">System and activity logs (infinite scroll).</p>

      <div className="flex flex-wrap gap-3 mb-4">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Level</span>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as "INFO" | "WARN" | "ERROR" | "")}
            className="rounded border bg-white px-2 py-1 text-sm"
          >
            <option value="">All</option>
            <option value="INFO">INFO</option>
            <option value="WARN">WARN</option>
            <option value="ERROR">ERROR</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Status</span>
          <input
            type="number"
            placeholder="e.g. 200"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-24 rounded border bg-white px-2 py-1 text-sm"
          />
        </label>
      </div>

      {isLoading && <p className="text-gray-500">Loading logs…</p>}
      {error && <p className="text-red-600">{error.message}</p>}

      {data?.pages && (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm bg-white">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-2">Time</th>
                  <th className="text-left p-2">Level</th>
                  <th className="text-left p-2">Method</th>
                  <th className="text-left p-2">Path</th>
                  <th className="text-left p-2">Status</th>
                  <th className="text-left p-2">Duration</th>
                  <th className="text-left p-2">IP</th>
                </tr>
              </thead>
              <tbody>
                {data.pages.flatMap((page) =>
                  page.logs.map((log) => (
                    <tr key={log.id} className="border-t">
                      <td className="p-2 text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="p-2">{log.level}</td>
                      <td className="p-2 font-mono">{log.method}</td>
                      <td className="p-2 font-mono max-w-[200px] truncate" title={log.path}>
                        {log.path}
                      </td>
                      <td className="p-2">{log.status}</td>
                      <td className="p-2">{log.duration} ms</td>
                      <td className="p-2 text-muted-foreground">{log.ip}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div
            ref={sentinelRef}
            className="h-4 flex items-center justify-center text-muted-foreground text-sm"
            aria-hidden
          >
            {isFetchingNextPage && "Loading more…"}
            {!hasNextPage && data.pages.length > 0 && "No more logs."}
          </div>
        </>
      )}

      {data?.pages.length === 0 && !isLoading && !error && (
        <p className="text-gray-500">No logs yet.</p>
      )}
    </div>
  );
}
