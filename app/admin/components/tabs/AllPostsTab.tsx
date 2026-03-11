"use client";

import CustomFieldsEditor, { type CustomFieldsRecord } from "@/app/admin/components/common/CustomFieldsEditor";
import FeaturedImagePicker from "@/app/admin/components/common/FeaturedImagePicker";
import RevisionsList from "@/app/admin/components/common/RevisionsList";
import RichTextEditor from "@/app/admin/components/common/RichTextEditor";
import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";

type CategoryRef = { _id: string; name: string; slug?: string };
type TagRef = { _id: string; name: string; slug?: string };

type AuthorRef = { _id: string; name?: string; email?: string };
type Post = {
  _id: string;
  title: string;
  slug?: string;
  content?: string;
  excerpt?: string;
  status: "draft" | "scheduled" | "published";
  scheduledAt?: string | null;
  featuredImage: string;
  categories?: CategoryRef[];
  tags?: TagRef[];
  author?: AuthorRef;
  sticky?: boolean;
  customFields?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
};

type Category = { _id: string; name: string; slug?: string };
type Tag = { _id: string; name: string; slug?: string };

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

/** Format ISO string for datetime-local input (YYYY-MM-DDTHH:mm) */
function toDateTimeLocal(iso?: string | null) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const h = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${day}T${h}:${min}`;
  } catch {
    return "";
  }
}

/** Convert datetime-local value to ISO string for API */
function fromDateTimeLocal(value: string) {
  if (!value.trim()) return "";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : d.toISOString();
}

export default function AllPostsTab() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [formView, setFormView] = useState<"create" | Post | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: posts = [], isLoading, error } = useQuery({
    queryKey: ["posts", statusFilter],
    queryFn: async () => {
      const url = statusFilter === "all" ? `${API}/admin/posts` : `${API}/admin/posts?status=${statusFilter}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch posts");
      }
      const data = await res.json();
      return (data.posts ?? []) as Post[];
    },
  });

  const filtered = useMemo(() => {
    if (!search.trim()) return posts;
    const q = search.toLowerCase();
    return posts.filter(
      (p) =>
        (p.title ?? "").toLowerCase().includes(q) ||
        (p.excerpt ?? "").toLowerCase().includes(q)
    );
  }, [posts, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const paginated = useMemo(
    () => filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
    [filtered, currentPage]
  );

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/admin/posts/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to delete");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      setDeleteConfirmId(null);
      toast.success("Post deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const patchPostMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      sticky,
    }: {
      id: string;
      status?: "draft" | "scheduled" | "published";
      sticky?: boolean;
    }) => {
      const body: Record<string, unknown> = {};
      if (status) body.status = status;
      if (typeof sticky === "boolean") body.sticky = sticky;
      const res = await fetch(`${API}/admin/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      return data;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      if (vars.status) toast.success(`Post set to ${vars.status}`);
      if (typeof vars.sticky === "boolean") toast.success(vars.sticky ? "Post pinned" : "Post unpinned");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading posts…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 text-red-600">Error: {(error as Error).message}</div>
    );
  }

  if (formView) {
    const editingPost = formView === "create" ? null : formView;
    return (
      <div className="p-4">
        <PostForm
          key={editingPost?._id ?? "create"}
          post={editingPost}
          onBack={() => setFormView(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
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
          <h1 className="text-2xl font-semibold mb-1">All Posts</h1>
          <p className="text-gray-600">Create, edit, publish or draft posts. Assign categories, tags and a required featured image.</p>
        </div>
        <button
          type="button"
          onClick={() => setFormView("create")}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
        >
          Create post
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
          <option value="scheduled">Scheduled</option>
          <option value="published">Published</option>
        </select>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm bg-white">
          <thead className="border-b border-gray-200">
            <tr>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Image</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Title</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Sticky</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Categories</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Tags</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Updated</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-gray-500">
                  No posts found.
                </td>
              </tr>
            ) : (
              paginated.map((post) => (
                <tr key={post._id} className="border-b border-gray-100 hover:bg-gray-50/50">
                  <td className="py-3 px-4">
                    <Image
                      src={post.featuredImage || "/images/default-avatar.png"}
                      alt={post.title}
                      width={48}
                      height={48}
                      className="rounded object-cover"
                    />
                  </td>
                  <td className="py-3 px-4 font-medium">{post.title}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        post.status === "published" ? "bg-green-100 text-green-800" : post.status === "scheduled" ? "bg-yellow-100 text-yellow-800" : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {post.status}
                    </span>
                    {post.status === "scheduled" && post.scheduledAt && (
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(post.scheduledAt)} {new Date(post.scheduledAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {post.sticky ? (
                      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">Pinned</span>
                    ) : (
                      "—"
                    )}
                    <button
                      type="button"
                      onClick={() => patchPostMutation.mutate({ id: post._id, sticky: !post.sticky })}
                      disabled={patchPostMutation.isPending}
                      className="ml-1 text-xs text-gray-600 hover:underline"
                    >
                      {post.sticky ? "Unpin" : "Pin"}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    {(post.categories ?? []).map((c) => c.name).join(", ") || "—"}
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    {(post.tags ?? []).map((t) => t.name).join(", ") || "—"}
                  </td>
                  <td className="py-3 px-4 text-gray-600">{formatDate(post.updatedAt)}</td>
                  <td className="py-3 px-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormView(post)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Edit
                    </button>
                    {post.status === "published" ? (
                      <button
                        type="button"
                        onClick={() => patchPostMutation.mutate({ id: post._id, status: "draft" })}
                        disabled={patchPostMutation.isPending}
                        className="text-amber-600 hover:underline text-sm"
                      >
                        Draft
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => patchPostMutation.mutate({ id: post._id, status: "published" })}
                        disabled={patchPostMutation.isPending}
                        className="text-green-600 hover:underline text-sm"
                      >
                        Publish
                      </button>
                    )}
                    {deleteConfirmId === post._id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(post._id)}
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
                        onClick={() => setDeleteConfirmId(post._id)}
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
            Showing {currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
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

function PostForm({
  post,
  onBack,
  onSuccess,
}: {
  post: Post | null;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [status, setStatus] = useState<"draft" | "scheduled" | "published">(post?.status ?? "draft");
  const [scheduledAt, setScheduledAt] = useState(toDateTimeLocal(post?.scheduledAt) ?? "");
  const [authorId, setAuthorId] = useState<string>(post?.author?._id ?? "");
  const [featuredImage, setFeaturedImage] = useState(post?.featuredImage ?? "");
  const [categoryIds, setCategoryIds] = useState<string[]>(
    (post?.categories ?? []).map((c) => c._id)
  );
  const [tagIds, setTagIds] = useState<string[]>(
    (post?.tags ?? []).map((t) => t._id)
  );
  const [sticky, setSticky] = useState(post?.sticky ?? false);
  const [customFields, setCustomFields] = useState<CustomFieldsRecord>(
    (post?.customFields && typeof post.customFields === "object" && !Array.isArray(post.customFields)
      ? post.customFields as CustomFieldsRecord
      : {})
  );
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/categories`);
      if (!res.ok) throw new Error("Failed to fetch categories");
      const data = await res.json();
      return (data.categories ?? []) as Category[];
    },
  });

  const { data: tags = [] } = useQuery({
    queryKey: ["tags"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/tags`);
      if (!res.ok) throw new Error("Failed to fetch tags");
      const data = await res.json();
      return (data.tags ?? []) as Tag[];
    },
  });

  const { data: users = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/users`);
      if (!res.ok) throw new Error("Failed to fetch users");
      const data = await res.json();
      return (data.users ?? []) as { _id: string; name?: string; email?: string }[];
    },
  });

  const toggleCategory = (id: string) => {
    setCategoryIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleTag = (id: string) => {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/admin/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim() || undefined,
          excerpt: excerpt.trim() || undefined,
          status,
          featuredImage,
          categories: categoryIds,
          tags: tagIds,
          author: authorId || undefined,
          sticky,
          scheduledAt: status === "scheduled" && scheduledAt.trim() ? fromDateTimeLocal(scheduledAt) : undefined,
          customFields,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create");
      return data;
    },
    onSuccess: () => {
      toast.success("Post created");
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!post) return;
      const res = await fetch(`${API}/admin/posts/${post._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim() || undefined,
          excerpt: excerpt.trim() || undefined,
          status,
          featuredImage,
          categories: categoryIds,
          tags: tagIds,
          author: authorId || undefined,
          sticky,
          scheduledAt: status === "scheduled" && scheduledAt.trim() ? fromDateTimeLocal(scheduledAt) : undefined,
          customFields,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      return data;
    },
    onSuccess: () => {
      toast.success("Post updated");
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const applyRestoredPost = (p: Record<string, unknown>) => {
    setTitle((p.title as string) ?? "");
    setContent((p.content as string) ?? "");
    setExcerpt((p.excerpt as string) ?? "");
    setStatus(((p.status as string) === "published" ? "published" : (p.status as string) === "scheduled" ? "scheduled" : "draft") as "draft" | "scheduled" | "published");
    setScheduledAt(toDateTimeLocal((p.scheduledAt as string) ?? ""));
    const auth = p.author;
    setAuthorId(typeof auth === "string" ? auth : (auth && typeof auth === "object" && typeof (auth as { _id?: string })._id === "string" ? (auth as { _id: string })._id : ""));
    setFeaturedImage((p.featuredImage as string) ?? "");
    setCategoryIds(Array.isArray(p.categories) ? (p.categories as { _id: string }[]).map((c) => c._id) : []);
    setTagIds(Array.isArray(p.tags) ? (p.tags as { _id: string }[]).map((t) => t._id) : []);
    setSticky(Boolean(p.sticky));
    const cf = p.customFields;
    setCustomFields(cf && typeof cf === "object" && !Array.isArray(cf) ? (cf as CustomFieldsRecord) : {});
  };

  const isEdit = !!post;
  const submit = () => {
    if (!title.trim() || !featuredImage) {
      toast.error("Title and featured image are required");
      return;
    }
    if (status === "scheduled") {
      if (!scheduledAt.trim()) {
        toast.error("Please set a publish date and time for scheduled posts");
        return;
      }
      const iso = fromDateTimeLocal(scheduledAt);
      if (!iso || new Date(iso).getTime() <= Date.now()) {
        toast.error("Scheduled date must be in the future");
        return;
      }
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
        <h2 className="text-xl font-semibold">{isEdit ? "Edit post" : "Create post"}</h2>
      </div>
      <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1 font-bold">Title (required)</label>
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
              placeholder="Post content"
              minHeight="400px"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1 font-bold">Excerpt (optional)</label>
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
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="postStatus"
                  checked={status === "draft"}
                  onChange={() => setStatus("draft")}
                  className="rounded-full"
                />
                <span className="text-sm">Draft</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="postStatus"
                  checked={status === "scheduled"}
                  onChange={() => setStatus("scheduled")}
                  className="rounded-full"
                />
                <span className="text-sm">Scheduled</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="postStatus"
                  checked={status === "published"}
                  onChange={() => setStatus("published")}
                  className="rounded-full"
                />
                <span className="text-sm">Published</span>
              </label>
            </div>
            {status === "scheduled" && (
              <div className="mt-3">
                <label className="block text-sm text-gray-600 mb-1 font-bold">Publish date & time</label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  min={(() => {
                    const d = new Date();
                    d.setMinutes(d.getMinutes() + 1);
                    const y = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, "0");
                    const day = String(d.getDate()).padStart(2, "0");
                    const h = String(d.getHours()).padStart(2, "0");
                    const min = String(d.getMinutes()).padStart(2, "0");
                    return `${y}-${m}-${day}T${h}:${min}`;
                  })()}
                  className="w-full max-w-xs p-2 border border-gray-300 rounded-md text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">Post will auto-publish at this time (call the publish-scheduled API via cron for auto-publish).</p>
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1 font-bold">Author</label>
            <select
              value={authorId}
              onChange={(e) => setAuthorId(e.target.value)}
              className="w-full max-w-xs p-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">— No author —</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name || u.email || u._id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="flex items-center gap-2 cursor-pointer font-bold">
              <input
                type="checkbox"
                checked={sticky}
                onChange={(e) => setSticky(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm text-gray-700 font-bold">Sticky post (show at top of lists)</span>
            </label>
          </div>
          <FeaturedImagePicker
            value={featuredImage}
            onChange={setFeaturedImage}
            folder="posts"
            label="Featured image (required)"
            required
          />
          <div>
            <label className="block text-sm text-gray-600 mb-2 font-bold">Categories</label>
            <div className="border border-gray-300 rounded-md p-3 max-h-32 overflow-y-auto bg-gray-50 flex flex-wrap gap-2">
              {categories.length === 0 ? (
                <p className="text-sm text-gray-500">No categories. Create some in the Categories tab.</p>
              ) : (
                categories.map((c) => (
                  <label key={c._id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={categoryIds.includes(c._id)}
                      onChange={() => toggleCategory(c._id)}
                      className="rounded"
                    />
                    <span className="text-sm">{c.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-2 font-bold">Tags</label>
            <div className="border border-gray-300 rounded-md p-3 max-h-32 overflow-y-auto bg-gray-50 flex flex-wrap gap-2">
              {tags.length === 0 ? (
                <p className="text-sm text-gray-500">No tags. Create some in the Tags tab.</p>
              ) : (
                tags.map((t) => (
                  <label key={t._id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tagIds.includes(t._id)}
                      onChange={() => toggleTag(t._id)}
                      className="rounded"
                    />
                    <span className="text-sm">{t.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
          <CustomFieldsEditor value={customFields} onChange={setCustomFields} />
          {isEdit && post && (
            <RevisionsList
              refType="Post"
              refId={post._id}
              onRestore={applyRestoredPost}
            />
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={submit}
              disabled={pending || !title.trim() || !featuredImage}
              className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {pending ? "Saving…" : isEdit ? "Update" : "Create"}
            </button>
            <button type="button" onClick={onBack} className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">Cancel</button>
          </div>
      </div>
    </div>
  );
}
