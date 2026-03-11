"use client";

import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

type Revision = {
  _id: string;
  refType: string;
  refId: string;
  snapshot: Record<string, unknown>;
  createdAt: string;
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export default function RevisionsList({
  refType,
  refId,
  onRestore,
}: {
  refType: "Post" | "Page" | "Product";
  refId: string;
  onRestore: (restored: Record<string, unknown>) => void;
}) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["revisions", refType, refId],
    queryFn: async () => {
      const res = await fetch(
        `${API}/admin/revisions?refType=${encodeURIComponent(refType)}&refId=${encodeURIComponent(refId)}`
      );
      if (!res.ok) throw new Error("Failed to fetch revisions");
      const json = await res.json();
      return (json.revisions ?? []) as Revision[];
    },
    enabled: !!refId,
  });

  const restoreMutation = useMutation({
    mutationFn: async (revisionId: string) => {
      const res = await fetch(`${API}/admin/revisions/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revisionId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Restore failed");
      return json;
    },
    onSuccess: (data) => {
      const doc = data.post ?? data.page;
      if (doc) onRestore(doc);
      queryClient.invalidateQueries({ queryKey: ["revisions", refType, refId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      toast.success("Revision restored");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const revisions = (data ?? []) as Revision[];

  if (isLoading) {
    return (
      <div className="text-sm text-gray-500">Loading revisions…</div>
    );
  }
  if (revisions.length === 0) {
    return (
      <div className="text-sm text-gray-500">No revisions yet. Save this {refType.toLowerCase()} to create one.</div>
    );
  }

  return (
    <div>
      <label className="block text-sm text-gray-600 mb-2">Revision history</label>
      <ul className="border border-gray-300 rounded-md divide-y divide-gray-200 max-h-40 overflow-y-auto">
        {revisions.map((r) => (
          <li
            key={r._id}
            className="flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50"
          >
            <span className="text-gray-700">{formatDate(r.createdAt)}</span>
            <button
              type="button"
              onClick={() => restoreMutation.mutate(r._id)}
              disabled={restoreMutation.isPending}
              className="text-blue-600 hover:underline disabled:opacity-50"
            >
              Restore
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
