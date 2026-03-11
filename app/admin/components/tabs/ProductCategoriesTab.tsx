"use client";

import FeaturedImagePicker from "@/app/admin/components/common/FeaturedImagePicker";
import RichTextEditor from "@/app/admin/components/common/RichTextEditor";
import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";
import toast from "react-hot-toast";

type Category = {
  _id: string;
  name: string;
  slug?: string;
  featuredImage: string;
  description?: string;
  createdAt?: string;
};

export default function ProductCategoriesTab() {
  const queryClient = useQueryClient();
  const [formView, setFormView] = useState<"create" | Category | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: categories = [], isLoading, error } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/product-categories`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch product categories");
      }
      const data = await res.json();
      return (data.categories ?? []) as Category[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/admin/product-categories/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to delete");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
      setDeleteConfirmId(null);
      toast.success("Product category deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading product categories…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 text-red-600">Error: {(error as Error).message}</div>
    );
  }

  if (formView) {
    const editingCategory = formView === "create" ? null : formView;
    return (
      <div className="p-4">
        <CategoryForm
          key={editingCategory?._id ?? "create"}
          category={editingCategory}
          onBack={() => setFormView(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["product-categories"] });
            setFormView(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold mb-1">Product Categories</h1>
          <p className="text-gray-600">Manage product categories. Featured image is required.</p>
        </div>
        <button
          type="button"
          onClick={() => setFormView("create")}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
        >
          Create category
        </button>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm bg-white">
          <thead className="border-b border-gray-200">
            <tr>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Image</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Name</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Slug</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-500">
                  No product categories yet. Create one.
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat._id} className="border-b border-gray-100 hover:bg-gray-50/50">
                  <td className="py-3 px-4">
                    <Image
                      src={cat.featuredImage || "/images/default-avatar.png"}
                      alt={cat.name}
                      width={40}
                      height={40}
                      className="rounded object-cover"
                    />
                  </td>
                  <td className="py-3 px-4 font-medium">{cat.name}</td>
                  <td className="py-3 px-4 text-gray-600">{cat.slug ?? "—"}</td>
                  <td className="py-3 px-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormView(cat)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Edit
                    </button>
                    {deleteConfirmId === cat._id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(cat._id)}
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
                        onClick={() => setDeleteConfirmId(cat._id)}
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
    </div>
  );
}

function CategoryForm({
  category,
  onBack,
  onSuccess,
}: {
  category: Category | null;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [featuredImage, setFeaturedImage] = useState(category?.featuredImage ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/admin/product-categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), featuredImage, description: description.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create");
      return data;
    },
    onSuccess: () => {
      toast.success("Product category created");
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!category) return;
      const res = await fetch(`${API}/admin/product-categories/${category._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), featuredImage, description: description.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      return data;
    },
    onSuccess: () => {
      toast.success("Product category updated");
      queryClient.invalidateQueries({ queryKey: ["product-categories"] });
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const isEdit = !!category;
  const submit = () => {
    if (!name.trim() || !featuredImage) {
      toast.error("Name and featured image are required");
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
        <h2 className="text-xl font-semibold">{isEdit ? "Edit product category" : "Create product category"}</h2>
      </div>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">Name (required)</label>
          <input
            type="text"
            className="w-full p-2 border border-gray-300 rounded-md"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <FeaturedImagePicker
          value={featuredImage}
          onChange={setFeaturedImage}
          folder="product-categories"
          label="Featured image (required)"
          required
        />
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">Description (optional)</label>
          <RichTextEditor
            value={description}
            onChange={setDescription}
            placeholder="Description"
            minHeight="200px"
          />
        </div>
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={submit}
            disabled={pending || !name.trim() || !featuredImage}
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
