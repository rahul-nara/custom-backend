"use client";

import FeaturedImagePicker from "@/app/admin/components/common/FeaturedImagePicker";
import RichTextEditor from "@/app/admin/components/common/RichTextEditor";
import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";
import toast from "react-hot-toast";

type Tag = {
  _id: string;
  name: string;
  slug?: string;
  featuredImage: string;
  description?: string;
  createdAt?: string;
};

export default function ProductTagsTab() {
  const queryClient = useQueryClient();
  const [formView, setFormView] = useState<"create" | Tag | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: tags = [], isLoading, error } = useQuery({
    queryKey: ["product-tags"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/product-tags`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch product tags");
      }
      const data = await res.json();
      return (data.tags ?? []) as Tag[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/admin/product-tags/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to delete");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-tags"] });
      setDeleteConfirmId(null);
      toast.success("Product tag deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading product tags…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 text-red-600">Error: {(error as Error).message}</div>
    );
  }

  if (formView) {
    const editingTag = formView === "create" ? null : formView;
    return (
      <div className="p-4">
        <TagForm
          key={editingTag?._id ?? "create"}
          tag={editingTag}
          onBack={() => setFormView(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["product-tags"] });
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
          <h1 className="text-2xl font-semibold mb-1">Product Tags</h1>
          <p className="text-gray-600">Manage product tags. Featured image is required.</p>
        </div>
        <button
          type="button"
          onClick={() => setFormView("create")}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
        >
          Create tag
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
            {tags.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-500">
                  No product tags yet. Create one.
                </td>
              </tr>
            ) : (
              tags.map((tag) => (
                <tr key={tag._id} className="border-b border-gray-100 hover:bg-gray-50/50">
                  <td className="py-3 px-4">
                    <Image
                      src={tag.featuredImage || "/images/default-avatar.png"}
                      alt={tag.name}
                      width={40}
                      height={40}
                      className="rounded object-cover"
                    />
                  </td>
                  <td className="py-3 px-4 font-medium">{tag.name}</td>
                  <td className="py-3 px-4 text-gray-600">{tag.slug ?? "—"}</td>
                  <td className="py-3 px-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormView(tag)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Edit
                    </button>
                    {deleteConfirmId === tag._id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(tag._id)}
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
                        onClick={() => setDeleteConfirmId(tag._id)}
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

function TagForm({
  tag,
  onBack,
  onSuccess,
}: {
  tag: Tag | null;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [name, setName] = useState(tag?.name ?? "");
  const [featuredImage, setFeaturedImage] = useState(tag?.featuredImage ?? "");
  const [description, setDescription] = useState(tag?.description ?? "");
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/admin/product-tags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), featuredImage, description: description.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create");
      return data;
    },
    onSuccess: () => {
      toast.success("Product tag created");
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!tag) return;
      const res = await fetch(`${API}/admin/product-tags/${tag._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), featuredImage, description: description.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      return data;
    },
    onSuccess: () => {
      toast.success("Product tag updated");
      queryClient.invalidateQueries({ queryKey: ["product-tags"] });
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const isEdit = !!tag;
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
        <h2 className="text-xl font-semibold">{isEdit ? "Edit product tag" : "Create product tag"}</h2>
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
          folder="product-tags"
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
