"use client";

import { API } from "@/config";
import { useQuery } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from "@tanstack/react-table";
import { useMemo, useState, useCallback } from "react";

type AffiliateStats = {
  clicksCount: number;
  conversionsCount: number;
  totalPayout: number;
  recentClicks: Array<{
    clickId: string;
    offerUrl: string;
    sub1: string | null;
    sub2: string | null;
    sub3: string | null;
    ip: string | null;
    createdAt: string;
    _count: { conversions: number };
  }>;
};

export type AffiliateClickRow = {
  clickId: string;
  offerUrl: string;
  sub1: string | null;
  sub2: string | null;
  sub3: string | null;
  ip: string | null;
  userAgent: string | null;
  referer: string | null;
  createdAt: string;
  _count: { conversions: number };
};

type ClicksResponse = {
  clicks: AffiliateClickRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const PAGE_SIZES = [10, 20, 50, 100];
const SORT_FIELD_LIST = ["createdAt", "offerUrl", "clickId", "sub1", "sub2", "sub3"] as const;
type SortField = (typeof SORT_FIELD_LIST)[number];

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function escapeCsvCell(s: string): string {
  const t = String(s ?? "").replace(/"/g, '""');
  return t.includes(",") || t.includes('"') || t.includes("\n") ? `"${t}"` : t;
}

function downloadCsv(rows: AffiliateClickRow[]) {
  const headers = [
    "Click ID",
    "Offer URL",
    "Sub1",
    "Sub2",
    "Sub3",
    "IP",
    "Conversions",
    "Created At",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        escapeCsvCell(r.clickId),
        escapeCsvCell(r.offerUrl),
        escapeCsvCell(r.sub1 ?? ""),
        escapeCsvCell(r.sub2 ?? ""),
        escapeCsvCell(r.sub3 ?? ""),
        escapeCsvCell(r.ip ?? ""),
        escapeCsvCell(String(r._count.conversions)),
        escapeCsvCell(formatDate(r.createdAt)),
      ].join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `affiliate-clicks-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const columnHelper = createColumnHelper<AffiliateClickRow>();

export default function AffiliateTab() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [searchApplied, setSearchApplied] = useState("");
  const [sub1, setSub1] = useState("");
  const [sub2, setSub2] = useState("");
  const [sub3, setSub3] = useState("");
  const [sub1Applied, setSub1Applied] = useState("");
  const [sub2Applied, setSub2Applied] = useState("");
  const [sub3Applied, setSub3Applied] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const { data: statsData, isLoading: statsLoading, error: statsError } = useQuery({
    queryKey: ["affiliate-stats"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/affiliate/stats`);
      if (!res.ok) throw new Error("Failed to load affiliate stats");
      return res.json() as Promise<AffiliateStats>;
    },
  });

  const {
    data: clicksData,
    isLoading: clicksLoading,
    error: clicksError,
  } = useQuery({
    queryKey: [
      "affiliate-clicks",
      page,
      pageSize,
      searchApplied,
      sub1Applied || null,
      sub2Applied || null,
      sub3Applied || null,
      sortBy,
      sortOrder,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", String(pageSize));
      if (searchApplied) params.set("search", searchApplied);
      if (sub1Applied) params.set("sub1", sub1Applied);
      if (sub2Applied) params.set("sub2", sub2Applied);
      if (sub3Applied) params.set("sub3", sub3Applied);
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      const res = await fetch(`${API}/admin/affiliate/clicks?${params}`);
      if (!res.ok) throw new Error("Failed to load clicks");
      return res.json() as Promise<ClicksResponse>;
    },
  });

  const applyFilters = useCallback(() => {
    setSearchApplied(search);
    setSub1Applied(sub1.trim());
    setSub2Applied(sub2.trim());
    setSub3Applied(sub3.trim());
    setPage(1);
  }, [search, sub1, sub2, sub3]);

  const clearFilters = useCallback(() => {
    setSearch("");
    setSearchApplied("");
    setSub1("");
    setSub2("");
    setSub3("");
    setSub1Applied("");
    setSub2Applied("");
    setSub3Applied("");
    setPage(1);
  }, []);

  const handleSort = useCallback((field: SortField) => {
    setSortBy(field);
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    setPage(1);
  }, []);

  const columns = useMemo(
    () => [
      columnHelper.accessor("clickId", {
        header: () => (
          <SortableHeader
            label="Click ID"
            currentSortBy={sortBy}
            currentOrder={sortOrder}
            field="clickId"
            onSort={handleSort}
          />
        ),
        cell: (ctx) => (
          <span className="font-mono text-xs block break-all">
            {String(ctx.getValue() ?? "")}
          </span>
        ),
      }),
      columnHelper.accessor("offerUrl", {
        header: () => (
          <SortableHeader
            label="Offer URL"
            currentSortBy={sortBy}
            currentOrder={sortOrder}
            field="offerUrl"
            onSort={handleSort}
          />
        ),
        cell: (ctx) => (
          <span className="block break-all">
            {ctx.getValue() ?? ""}
          </span>
        ),
      }),
      columnHelper.accessor("sub1", {
        header: () => (
          <SortableHeader
            label="Sub1"
            currentSortBy={sortBy}
            currentOrder={sortOrder}
            field="sub1"
            onSort={handleSort}
          />
        ),
        cell: (ctx) => ctx.getValue() ?? "—",
      }),
      columnHelper.accessor("sub2", {
        header: () => (
          <SortableHeader
            label="Sub2"
            currentSortBy={sortBy}
            currentOrder={sortOrder}
            field="sub2"
            onSort={handleSort}
          />
        ),
        cell: (ctx) => ctx.getValue() ?? "—",
      }),
      columnHelper.accessor("sub3", {
        header: () => (
          <SortableHeader
            label="Sub3"
            currentSortBy={sortBy}
            currentOrder={sortOrder}
            field="sub3"
            onSort={handleSort}
          />
        ),
        cell: (ctx) => ctx.getValue() ?? "—",
      }),
      columnHelper.accessor((r) => r._count.conversions, {
        id: "conversions",
        header: "Conversions",
        cell: (ctx) => ctx.getValue(),
      }),
      columnHelper.accessor("createdAt", {
        header: () => (
          <SortableHeader
            label="Date"
            currentSortBy={sortBy}
            currentOrder={sortOrder}
            field="createdAt"
            onSort={handleSort}
          />
        ),
        cell: (ctx) => (
          <span className="text-muted-foreground whitespace-nowrap">
            {formatDate(ctx.getValue())}
          </span>
        ),
      }),
    ] as ColumnDef<AffiliateClickRow>[],
    [sortBy, sortOrder, handleSort]
  );

  // TanStack Table returns unstable function refs; React Compiler skips this by design.
  const table = useReactTable({
    data: clicksData?.clicks ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: clicksData?.totalPages ?? 0,
  });

  const handleExportCsv = useCallback(() => {
    const rows = clicksData?.clicks ?? [];
    if (rows.length === 0) return;
    downloadCsv(rows);
  }, [clicksData?.clicks]);

  if (statsLoading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-4">Affiliate tracking</h1>
        <p className="text-gray-500">Loading…</p>
      </div>
    );
  }

  if (statsError) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-4">Affiliate Tracking</h1>
        <p className="text-red-600">{(statsError as Error).message}</p>
      </div>
    );
  }

  const stats = statsData!;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Affiliate Tracking</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
        <div className="rounded-lg border border-gray-200 bg-card p-4 bg-white">
          <p className="text-sm text-muted-foreground">Total clicks</p>
          <p className="text-2xl font-semibold">{stats.clicksCount}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-card p-4 bg-white">
          <p className="text-sm text-muted-foreground">Conversions</p>
          <p className="text-2xl font-semibold">{stats.conversionsCount}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-card p-4 bg-white">
          <p className="text-sm text-muted-foreground">Total payout (approved)</p>
          <p className="text-2xl font-semibold">
            {stats.totalPayout.toFixed(2)}{" "}
            <span className="text-sm font-normal text-muted-foreground">USD</span>
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-card p-4 bg-white">
        <p className="text-sm font-medium text-muted-foreground mb-3">Clicks</p>

        <div className="flex flex-wrap gap-3 mb-4">
          <input
            type="text"
            placeholder="Search (Click ID or Offer URL)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilters()}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm w-56"
          />
          <button
            type="button"
            onClick={applyFilters}
            className="rounded border border-gray-300 bg-gray-100 px-3 py-1.5 text-sm hover:bg-gray-200"
          >
            Search / Apply filters
          </button>
          <input
            type="text"
            placeholder="Sub1 filter"
            value={sub1}
            onChange={(e) => setSub1(e.target.value)}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm w-28"
          />
          <input
            type="text"
            placeholder="Sub2 filter"
            value={sub2}
            onChange={(e) => setSub2(e.target.value)}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm w-28"
          />
          <input
            type="text"
            placeholder="Sub3 filter"
            value={sub3}
            onChange={(e) => setSub3(e.target.value)}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm w-28"
          />
          <button
            type="button"
            onClick={clearFilters}
            className="rounded border border-gray-300 bg-gray-100 px-3 py-1.5 text-sm hover:bg-gray-200"
          >
            Clear filters
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!(clicksData?.clicks?.length)}
            className="rounded border border-green-600 bg-green-600 text-white px-3 py-1.5 text-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Export CSV
          </button>
        </div>

        {clicksLoading && <p className="text-sm text-gray-500 mb-2">Loading clicks…</p>}
        {clicksError && (
          <p className="text-sm text-red-600 mb-2">{(clicksError as Error).message}</p>
        )}

        {clicksData?.clicks.length === 0 && !clicksLoading ? (
          <p className="text-sm text-muted-foreground">No clicks yet.</p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-[13px] bg-white">
                <thead className="bg-blue-100">
                  {table.getHeaderGroups().map((hg) => (
                    <tr key={hg.id}>
                      {hg.headers.map((h) => (
                        <th key={h.id} className="text-left p-2 font-medium">
                          {flexRender(h.column.columnDef.header, h.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="border-t border-gray-200">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-2">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Rows per page</span>
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="rounded border bg-white px-2 py-1 text-sm"
                >
                  {PAGE_SIZES.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <span className="text-sm text-muted-foreground">
                Page {clicksData?.page ?? 0} of {clicksData?.totalPages ?? 0} ({clicksData?.total ?? 0} total)
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || clicksLoading}
                  className="rounded border bg-white px-2 py-1 text-sm disabled:opacity-50"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= (clicksData?.totalPages ?? 1) || clicksLoading}
                  className="rounded border bg-white px-2 py-1 text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 rounded-lg border border-gray-200 bg-card p-4 bg-white">
        <p className="text-sm font-medium text-muted-foreground mb-2">Usage</p>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
          <li>
            <strong>Click link:</strong>{" "}
            <code className="bg-gray-100 px-1 rounded text-xs">
              {typeof window !== "undefined"
                ? `${window.location.origin}/api/affiliate/click?to=URL&sub1=...&sub2=...&sub3=...`
                : "/api/affiliate/click?to=URL&sub1=...&sub2=...&sub3=..."}
            </code>
          </li>
          <li>
            <strong>Postback URL:</strong>{" "}
            <code className="bg-gray-100 px-1 rounded text-xs">
              {typeof window !== "undefined"
                ? `${window.location.origin}/api/affiliate/postback?click_id=...&payout=...&currency=USD&status=approved`
                : "/api/affiliate/postback?click_id=...&payout=...&currency=USD&status=approved"}
            </code>
          </li>
        </ul>
      </div>
    </div>
  );
}

function SortableHeader({
  label,
  currentSortBy,
  currentOrder,
  field,
  onSort,
}: {
  label: string;
  currentSortBy: string;
  currentOrder: string;
  field: SortField;
  onSort: (f: SortField) => void;
}) {
  if (!SORT_FIELD_LIST.includes(field)) return <span>{label}</span>;
  const isActive = currentSortBy === field;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="inline-flex items-center gap-1 hover:underline focus:outline-none"
    >
      {label}
      {isActive ? (
        <span className="text-muted-foreground" aria-hidden>
          {currentOrder === "asc" ? " ↑" : " ↓"}
        </span>
      ) : (
        <span className="text-muted-foreground opacity-50" aria-hidden>↕</span>
      )}
    </button>
  );
}
