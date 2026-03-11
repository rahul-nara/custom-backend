"use client";

import CustomFieldsEditor, { type CustomFieldsRecord } from "@/app/admin/components/common/CustomFieldsEditor";
import FeaturedImagePicker from "@/app/admin/components/common/FeaturedImagePicker";
import RevisionsList from "@/app/admin/components/common/RevisionsList";
import RichTextEditor from "@/app/admin/components/common/RichTextEditor";
import Loading from "@/components/common/loading";
import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";

type Page = {
  _id: string;
  title: string;
  slug?: string;
  content?: string;
  excerpt?: string;
  status: "draft" | "published";
  featuredImage: string;
  customFields?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
};

const PAGE_SIZE = 10;

function formatDate(iso?: string) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function AllPagesTab() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [formView, setFormView] = useState<"create" | Page | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: pages = [], isLoading, error } = useQuery({
    queryKey: ["pages", statusFilter],
    queryFn: async () => {
      const url =
        statusFilter === "all"
          ? `${API}/admin/pages`
          : `${API}/admin/pages?status=${statusFilter}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch pages");
      }
      const data = await res.json();
      return (data.pages ?? []) as Page[];
    },
  });

  const filtered = useMemo(() => {
    if (!search.trim()) return pages;
    const q = search.toLowerCase();
    return pages.filter(
      (p) =>
        (p.title ?? "").toLowerCase().includes(q) ||
        (p.excerpt ?? "").toLowerCase().includes(q)
    );
  }, [pages, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const paginated = useMemo(
    () => filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
    [filtered, currentPage]
  );

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/admin/pages/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to delete");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      setDeleteConfirmId(null);
      toast.success("Page deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "draft" | "published";
    }) => {
      const res = await fetch(`${API}/admin/pages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update status");
      return data;
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      toast.success(`Page set to ${status}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <Loading />
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 text-red-600">
        Error: {(error as Error).message}
      </div>
    );
  }

  if (formView) {
    const editingPage = formView === "create" ? null : formView;
    return (
      <div className="p-4">
        <PageForm
          key={editingPage?._id ?? "create"}
          page={editingPage}
          onBack={() => setFormView(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["pages"] });
            setFormView(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold mb-1">All Pages</h1>
          <p className="text-gray-600">
            Create, edit, publish or draft pages. Featured image is required.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormView("create")}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
        >
          Create page
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 mb-4">
        <input
          type="search"
          placeholder="Search by title or excerpt…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 bg-white border border-gray-300 rounded-md text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 bg-white border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm bg-white">
          <thead className="border-b border-gray-200">
            <tr>
              <th className="text-left py-3 px-4 font-medium text-gray-700">
                Image
              </th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">
                Title
              </th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">
                Status
              </th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">
                Updated
              </th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-500">
                  No pages found.
                </td>
              </tr>
            ) : (
              paginated.map((p) => (
                <tr
                  key={p._id}
                  className="border-b border-gray-100 hover:bg-gray-50/50"
                >
                  <td className="py-3 px-4">
                    <Image
                      src={p.featuredImage || "/images/default-avatar.png"}
                      alt={p.title}
                      width={48}
                      height={48}
                      className="rounded object-cover"
                    />
                  </td>
                  <td className="py-3 px-4 font-medium">{p.title}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        p.status === "published"
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    {formatDate(p.updatedAt)}
                  </td>
                  <td className="py-3 px-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormView(p)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Edit
                    </button>
                    {p.status === "published" ? (
                      <button
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({ id: p._id, status: "draft" })
                        }
                        disabled={statusMutation.isPending}
                        className="text-amber-600 hover:underline text-sm"
                      >
                        Draft
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({
                            id: p._id,
                            status: "published",
                          })
                        }
                        disabled={statusMutation.isPending}
                        className="text-green-600 hover:underline text-sm"
                      >
                        Publish
                      </button>
                    )}
                    {deleteConfirmId === p._id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(p._id)}
                          disabled={deleteMutation.isPending}
                          className="text-red-600 hover:underline text-sm font-medium"
                        >
                          Yes, delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="text-gray-600 hover:underline text-sm"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(p._id)}
                        className="text-red-600 hover:underline text-sm"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-gray-600">
            Showing {currentPage * PAGE_SIZE + 1}–
            {Math.min(
              (currentPage + 1) * PAGE_SIZE,
              filtered.length
            )}{" "}
            of {filtered.length}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage >= totalPages - 1}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PageForm({
  page,
  onBack,
  onSuccess,
}: {
  page: Page | null;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState(page?.title ?? "");
  const [content, setContent] = useState(page?.content ?? "");
  const [excerpt, setExcerpt] = useState(page?.excerpt ?? "");
  const [status, setStatus] = useState<"draft" | "published">(
    page?.status ?? "draft"
  );
  const [featuredImage, setFeaturedImage] = useState(page?.featuredImage ?? "");
  const [customFields, setCustomFields] = useState<CustomFieldsRecord>(
    (page?.customFields && typeof page.customFields === "object" && !Array.isArray(page.customFields)
      ? page.customFields as CustomFieldsRecord
      : {})
  );
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/admin/pages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim() || undefined,
          excerpt: excerpt.trim() || undefined,
          status,
          featuredImage,
          customFields,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create");
      return data;
    },
    onSuccess: () => {
      toast.success("Page created");
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!page) return;
      const res = await fetch(`${API}/admin/pages/${page._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim() || undefined,
          excerpt: excerpt.trim() || undefined,
          status,
          featuredImage,
          customFields,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      return data;
    },
    onSuccess: () => {
      toast.success("Page updated");
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const applyRestoredPage = (p: Record<string, unknown>) => {
    setTitle((p.title as string) ?? "");
    setContent((p.content as string) ?? "");
    setExcerpt((p.excerpt as string) ?? "");
    setStatus(((p.status as string) === "published" ? "published" : "draft") as "draft" | "published");
    setFeaturedImage((p.featuredImage as string) ?? "");
    const cf = p.customFields;
    setCustomFields(cf && typeof cf === "object" && !Array.isArray(cf) ? (cf as CustomFieldsRecord) : {});
  };

  const isEdit = !!page;
  const submit = () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (isEdit) updateMutation.mutate();
    else createMutation.mutate();
  };
  const pending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="w-full bg-white pt-6 pb-8 pl-6 pr-6 rounded-lg">
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-gray-600 hover:text-gray-900 p-2 rounded-md hover:bg-gray-100"
          aria-label="Back"
        >
          <span className="text-lg leading-none">←</span>
          <span>Back</span>
        </button>
        <h2 className="text-xl font-semibold">
          {isEdit ? "Edit page" : "Create page"}
        </h2>
      </div>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">
            Title (required)
          </label>
          <input
            type="text"
            className="w-full p-2 border border-gray-300 rounded-md"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">Content</label>
          <RichTextEditor
            value={content}
            onChange={setContent}
            placeholder="Page content"
            minHeight="400px"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">
            Excerpt (optional)
          </label>
          <textarea
            rows={2}
            className="w-full p-2 border border-gray-300 rounded-md"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Short excerpt"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">Status</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="pageStatus"
                checked={status === "draft"}
                onChange={() => setStatus("draft")}
                className="rounded-full"
              />
              <span className="text-sm">Draft</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="pageStatus"
                checked={status === "published"}
                onChange={() => setStatus("published")}
                className="rounded-full"
              />
              <span className="text-sm">Published</span>
            </label>
          </div>
        </div>
        <FeaturedImagePicker
          value={featuredImage}
          onChange={setFeaturedImage}
          folder="pages"
          label="Featured image"
        />
        <CustomFieldsEditor value={customFields} onChange={setCustomFields} />
        {isEdit && page && (
          <RevisionsList
            refType="Page"
            refId={page._id}
            onRestore={applyRestoredPage}
          />
        )}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={submit}
            disabled={pending || !title.trim()}
            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending ? "Saving…" : isEdit ? "Update" : "Create"}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
