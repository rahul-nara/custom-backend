"use client";

import { useQuery } from "@tanstack/react-query";
import { reportsResponseSchema, type ReportsResponse } from "@/lib/validations/reports";

const REPORTS_KEY = ["reports"] as const;

async function fetchReports(): Promise<ReportsResponse> {
  const res = await fetch("/api/reports");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error ?? `Reports failed: ${res.status}`);
  }
  const data = await res.json();
  return reportsResponseSchema.parse(data);
}

export function useReports() {
  return useQuery({
    queryKey: REPORTS_KEY,
    queryFn: fetchReports,
    staleTime: 60 * 1000, // 1 minute
  });
}
