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

type Product = {
  _id: string;
  title: string;
  slug?: string;
  content?: string;
  excerpt?: string;
  status: "draft" | "scheduled" | "published";
  scheduledAt?: string | null;
  featuredImage: string;
  productCategories?: CategoryRef[];
  productTags?: TagRef[];
  author?: AuthorRef;
  sticky?: boolean;
  customFields?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
};

type ProductCategory = { _id: string; name: string; slug?: string };
type ProductTag = { _id: string; name: string; slug?: string };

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

function fromDateTimeLocal(value: string) {
  if (!value.trim()) return "";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : d.toISOString();
}

export default function AllProductsTab() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [formView, setFormView] = useState<"create" | Product | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: products = [], isLoading, error } = useQuery({
    queryKey: ["products", statusFilter],
    queryFn: async () => {
      const url = statusFilter === "all" ? `${API}/admin/products` : `${API}/admin/products?status=${statusFilter}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch products");
      }
      const data = await res.json();
      return (data.products ?? []) as Product[];
    },
  });

  const filtered = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        (p.title ?? "").toLowerCase().includes(q) ||
        (p.excerpt ?? "").toLowerCase().includes(q)
    );
  }, [products, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const paginated = useMemo(
    () => filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
    [filtered, currentPage]
  );

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/admin/products/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to delete");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setDeleteConfirmId(null);
      toast.success("Product deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const patchProductMutation = useMutation({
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
      const res = await fetch(`${API}/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      return data;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      if (vars.status) toast.success(`Product set to ${vars.status}`);
      if (typeof vars.sticky === "boolean") toast.success(vars.sticky ? "Product pinned" : "Product unpinned");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading products…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 text-red-600">Error: {(error as Error).message}</div>
    );
  }

  if (formView) {
    const editingProduct = formView === "create" ? null : formView;
    return (
      <div className="p-4">
        <ProductForm
          key={editingProduct?._id ?? "create"}
          product={editingProduct}
          onBack={() => setFormView(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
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
          <h1 className="text-2xl font-semibold mb-1">All Products</h1>
          <p className="text-gray-600">Create, edit, publish or draft products. Assign product categories, tags and a required featured image.</p>
        </div>
        <button
          type="button"
          onClick={() => setFormView("create")}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
        >
          Create product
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
                  No products found.
                </td>
              </tr>
            ) : (
              paginated.map((product) => (
                <tr key={product._id} className="border-b border-gray-100 hover:bg-gray-50/50">
                  <td className="py-3 px-4">
                    <Image
                      src={product.featuredImage || "/images/default-avatar.png"}
                      alt={product.title}
                      width={48}
                      height={48}
                      className="rounded object-cover"
                    />
                  </td>
                  <td className="py-3 px-4 font-medium">{product.title}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        product.status === "published" ? "bg-green-100 text-green-800" : product.status === "scheduled" ? "bg-yellow-100 text-yellow-800" : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {product.status}
                    </span>
                    {product.status === "scheduled" && product.scheduledAt && (
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(product.scheduledAt)} {new Date(product.scheduledAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {product.sticky ? (
                      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">Pinned</span>
                    ) : (
                      "—"
                    )}
                    <button
                      type="button"
                      onClick={() => patchProductMutation.mutate({ id: product._id, sticky: !product.sticky })}
                      disabled={patchProductMutation.isPending}
                      className="ml-1 text-xs text-gray-600 hover:underline"
                    >
                      {product.sticky ? "Unpin" : "Pin"}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    {(product.productCategories ?? []).map((c) => c.name).join(", ") || "—"}
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    {(product.productTags ?? []).map((t) => t.name).join(", ") || "—"}
                  </td>
                  <td className="py-3 px-4 text-gray-600">{formatDate(product.updatedAt)}</td>
                  <td className="py-3 px-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormView(product)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Edit
                    </button>
                    {product.status === "published" ? (
                      <button
                        type="button"
                        onClick={() => patchProductMutation.mutate({ id: product._id, status: "draft" })}
                        disabled={patchProductMutation.isPending}
                        className="text-amber-600 hover:underline text-sm"
                      >
                        Draft
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => patchProductMutation.mutate({ id: product._id, status: "published" })}
                        disabled={patchProductMutation.isPending}
                        className="text-green-600 hover:underline text-sm"
                      >
                        Publish
                      </button>
                    )}
                    {deleteConfirmId === product._id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(product._id)}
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
                        onClick={() => setDeleteConfirmId(product._id)}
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

function ProductForm({
  product,
  onBack,
  onSuccess,
}: {
  product: Product | null;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState(product?.title ?? "");
  const [content, setContent] = useState(product?.content ?? "");
  const [excerpt, setExcerpt] = useState(product?.excerpt ?? "");
  const [status, setStatus] = useState<"draft" | "scheduled" | "published">(product?.status ?? "draft");
  const [scheduledAt, setScheduledAt] = useState(toDateTimeLocal(product?.scheduledAt) ?? "");
  const [authorId, setAuthorId] = useState<string>(product?.author?._id ?? "");
  const [featuredImage, setFeaturedImage] = useState(product?.featuredImage ?? "");
  const [categoryIds, setCategoryIds] = useState<string[]>(
    (product?.productCategories ?? []).map((c) => c._id)
  );
  const [tagIds, setTagIds] = useState<string[]>(
    (product?.productTags ?? []).map((t) => t._id)
  );
  const [sticky, setSticky] = useState(product?.sticky ?? false);
  const [customFields, setCustomFields] = useState<CustomFieldsRecord>(
    (product?.customFields && typeof product.customFields === "object" && !Array.isArray(product.customFields)
      ? product.customFields as CustomFieldsRecord
      : {})
  );
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/product-categories`);
      if (!res.ok) throw new Error("Failed to fetch product categories");
      const data = await res.json();
      return (data.categories ?? []) as ProductCategory[];
    },
  });

  const { data: tags = [] } = useQuery({
    queryKey: ["product-tags"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/product-tags`);
      if (!res.ok) throw new Error("Failed to fetch product tags");
      const data = await res.json();
      return (data.tags ?? []) as ProductTag[];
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
      const res = await fetch(`${API}/admin/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim() || undefined,
          excerpt: excerpt.trim() || undefined,
          status,
          featuredImage,
          productCategories: categoryIds,
          productTags: tagIds,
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
      toast.success("Product created");
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!product) return;
      const res = await fetch(`${API}/admin/products/${product._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim() || undefined,
          excerpt: excerpt.trim() || undefined,
          status,
          featuredImage,
          productCategories: categoryIds,
          productTags: tagIds,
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
      toast.success("Product updated");
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const applyRestoredProduct = (p: Record<string, unknown>) => {
    setTitle((p.title as string) ?? "");
    setContent((p.content as string) ?? "");
    setExcerpt((p.excerpt as string) ?? "");
    setStatus(((p.status as string) === "published" ? "published" : (p.status as string) === "scheduled" ? "scheduled" : "draft") as "draft" | "scheduled" | "published");
    setScheduledAt(toDateTimeLocal((p.scheduledAt as string) ?? ""));
    const auth = p.author;
    setAuthorId(typeof auth === "string" ? auth : (auth && typeof auth === "object" && typeof (auth as { _id?: string })._id === "string" ? (auth as { _id: string })._id : ""));
    setFeaturedImage((p.featuredImage as string) ?? "");
    setCategoryIds(Array.isArray(p.productCategories) ? (p.productCategories as { _id: string }[]).map((c) => c._id) : []);
    setTagIds(Array.isArray(p.productTags) ? (p.productTags as { _id: string }[]).map((t) => t._id) : []);
    setSticky(Boolean(p.sticky));
    const cf = p.customFields;
    setCustomFields(cf && typeof cf === "object" && !Array.isArray(cf) ? (cf as CustomFieldsRecord) : {});
  };

  const isEdit = !!product;
  const submit = () => {
    if (!title.trim() || !featuredImage) {
      toast.error("Title and featured image are required");
      return;
    }
    if (status === "scheduled") {
      if (!scheduledAt.trim()) {
        toast.error("Please set a publish date and time for scheduled products");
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
        <h2 className="text-xl font-semibold">{isEdit ? "Edit product" : "Create product"}</h2>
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
            placeholder="Product content"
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
              <input type="radio" name="productStatus" checked={status === "draft"} onChange={() => setStatus("draft")} className="rounded-full" />
              <span className="text-sm">Draft</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="productStatus" checked={status === "scheduled"} onChange={() => setStatus("scheduled")} className="rounded-full" />
              <span className="text-sm">Scheduled</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="productStatus" checked={status === "published"} onChange={() => setStatus("published")} className="rounded-full" />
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
              <p className="text-xs text-gray-500 mt-1">Product will auto-publish at this time.</p>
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
            <input type="checkbox" checked={sticky} onChange={(e) => setSticky(e.target.checked)} className="rounded" />
            <span className="text-sm text-gray-700 font-bold">Sticky product (show at top of lists)</span>
          </label>
        </div>
        <FeaturedImagePicker
          value={featuredImage}
          onChange={setFeaturedImage}
          folder="products"
          label="Featured image (required)"
          required
        />
        <div>
          <label className="block text-sm text-gray-600 mb-2 font-bold">Product Categories</label>
          <div className="border border-gray-300 rounded-md p-3 max-h-32 overflow-y-auto bg-gray-50 flex flex-wrap gap-2">
            {categories.length === 0 ? (
              <p className="text-sm text-gray-500">No product categories. Create some in the Product Categories tab.</p>
            ) : (
              categories.map((c) => (
                <label key={c._id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={categoryIds.includes(c._id)} onChange={() => toggleCategory(c._id)} className="rounded" />
                  <span className="text-sm">{c.name}</span>
                </label>
              ))
            )}
          </div>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-2 font-bold">Product Tags</label>
          <div className="border border-gray-300 rounded-md p-3 max-h-32 overflow-y-auto bg-gray-50 flex flex-wrap gap-2">
            {tags.length === 0 ? (
              <p className="text-sm text-gray-500">No product tags. Create some in the Product Tags tab.</p>
            ) : (
              tags.map((t) => (
                <label key={t._id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={tagIds.includes(t._id)} onChange={() => toggleTag(t._id)} className="rounded" />
                  <span className="text-sm">{t.name}</span>
                </label>
              ))
            )}
          </div>
        </div>
        <CustomFieldsEditor value={customFields} onChange={setCustomFields} />
        {isEdit && product && (
          <RevisionsList refType="Product" refId={product._id} onRestore={applyRestoredProduct} />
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
