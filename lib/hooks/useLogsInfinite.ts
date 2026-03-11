"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  logsResponseSchema,
  type LogsResponse,
  type LogsSearchParams,
} from "@/lib/validations/logs";

const LOGS_KEY = ["logs"] as const;
const DEFAULT_PAGE_SIZE = 20;

function buildLogsUrl(params: LogsSearchParams, page: number): string {
  const search = new URLSearchParams();
  search.set("page", String(page));
  search.set("pageSize", String(params.pageSize ?? DEFAULT_PAGE_SIZE));
  if (params.level) search.set("level", params.level);
  if (params.status !== undefined) search.set("status", String(params.status));
  return `/api/logs?${search.toString()}`;
}

async function fetchLogsPage(
  params: UseLogsInfiniteParams,
  page: number
): Promise<LogsResponse> {
  const fullParams: LogsSearchParams = {
    page,
    pageSize: params.pageSize ?? DEFAULT_PAGE_SIZE,
    level: params.level,
    status: params.status,
  };
  const url = buildLogsUrl(fullParams, page);
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error ?? `Logs failed: ${res.status}`);
  }
  const data = await res.json();
  return logsResponseSchema.parse(data);
}

export type UseLogsInfiniteParams = Partial<Omit<LogsSearchParams, "page">>;

export function useLogsInfinite(params: UseLogsInfiniteParams = {}) {
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  return useInfiniteQuery({
    queryKey: [...LOGS_KEY, params],
    queryFn: ({ pageParam }) =>
      fetchLogsPage(params, pageParam as number),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.count;
      const loaded = allPages.length * pageSize;
      return loaded < total ? allPages.length + 1 : undefined;
    },
  });
}
