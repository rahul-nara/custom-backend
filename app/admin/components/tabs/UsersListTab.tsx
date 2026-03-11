"use client";

import ProfileForm, { type ProfileFormInitialValues } from "@/app/admin/components/common/ProfileForm";
import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";

const FALLBACK_AVATAR = "/images/default-avatar.png";
const PAGE_SIZE = 10;
const ROLES = ["admin", "editor", "user"] as const;

type UserRow = {
  _id: string;
  name: string;
  email: string;
  role: string;
  image?: string;
  description?: string;
  createdAt?: string;
};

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

export default function UsersListTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [editUser, setEditUser] = useState<UserRow | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: users, isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await fetch(`${API}/admin/users`);
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch users");
      }
      const data = await response.json();
      return (data.users ?? []) as UserRow[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await fetch(`${API}/admin/users?userId=${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Failed to delete user");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setDeleteConfirmId(null);
      toast.success("User deleted successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filtered = useMemo(() => {
    const list = users ?? [];
    const bySearch =
      search.trim() === ""
        ? list
        : list.filter((u) => {
            const q = search.toLowerCase();
            return (
              (u.name ?? "").toLowerCase().includes(q) ||
              (u.email ?? "").toLowerCase().includes(q)
            );
          });
    const byRole =
      roleFilter === "all"
        ? bySearch
        : bySearch.filter((u) => (u.role ?? "").toLowerCase() === roleFilter.toLowerCase());
    return byRole;
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const paginated = useMemo(
    () => filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
    [filtered, currentPage]
  );

  const onSearchChange = (value: string) => {
    setSearch(value);
    setPage(0);
  };
  const onRoleFilterChange = (value: string) => {
    setRoleFilter(value);
    setPage(0);
  };

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading users...</p>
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

  if (editUser) {
    const initialValues: ProfileFormInitialValues = {
      name: editUser.name ?? "",
      email: editUser.email ?? "",
      role: editUser.role ?? "user",
      image: editUser.image ?? "",
      description: editUser.description ?? "",
    };
    return (
      <div className="p-4">
        <div className="w-full bg-white pt-6 pb-8 pl-6 pr-6 rounded-lg">
          <div className="flex items-center gap-3 mb-6">
            <button
              type="button"
              onClick={() => setEditUser(null)}
              className="flex items-center gap-1 text-gray-600 hover:text-gray-900 p-2 rounded-md hover:bg-gray-100"
              aria-label="Back"
            >
              <span className="text-lg leading-none">←</span>
              <span>Back</span>
            </button>
            <h2 className="text-xl font-semibold">Edit profile — {editUser.name ?? editUser.email}</h2>
          </div>
          <ProfileForm
            key={editUser._id}
            userId={editUser._id}
            initialValues={initialValues}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ["users"] });
              setEditUser(null);
            }}
            onCancel={() => setEditUser(null)}
            idPrefix="edit-"
            submitLabel="Update profile"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Registered Users</h1>
      <p className="text-gray-600 mb-6">Manage the registered users.</p>

      <div className="flex flex-wrap items-center gap-4 mb-4">
        <input
          type="search"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="px-3 py-2 bg-white border border-gray-300 rounded-md text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={roleFilter}
          onChange={(e) => onRoleFilterChange(e.target.value)}
          className="px-3 py-2 bg-white border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="w-full text-sm bg-white">
          <thead className="border-b border-gray-200">
            <tr>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Name</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Email</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Role</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Image</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Created At</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-500">
                  No users found.
                </td>
              </tr>
            ) : (
              paginated.map((row) => (
                <tr
                  key={row._id}
                  className="border-b border-gray-100 hover:bg-gray-50/50"
                >
                  <td className="py-3 px-4">{row.name ?? "—"}</td>
                  <td className="py-3 px-4">{row.email ?? "—"}</td>
                  <td className="py-3 px-4 capitalize">{row.role ?? "—"}</td>
                  <td className="py-3 px-4">
                    <Image
                      src={row.image ?? FALLBACK_AVATAR}
                      alt={row.name ?? "User"}
                      width={32}
                      height={32}
                      className="rounded-full object-cover"
                    />
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="py-3 px-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditUser(row)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Edit profile
                    </button>
                    {deleteConfirmId === row._id ? (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(row._id)}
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
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(row._id)}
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
