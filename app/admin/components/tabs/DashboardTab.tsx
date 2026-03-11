"use client";

import { API } from "@/config";
import { useAdminTab } from "@/app/admin/context/AdminTabContext";
import { useQuery } from "@tanstack/react-query";

type RecentItem = {
  _id: string;
  title: string;
  slug?: string;
  status: string;
  updatedAt: string;
};

type DashboardStats = {
  postsCount: number;
  pagesCount: number;
  usersCount: number;
  categoriesCount: number;
  tagsCount: number;
  recentPosts: RecentItem[];
  productsCount?: number;
  productCategoriesCount?: number;
  productTagsCount?: number;
  recentProducts?: RecentItem[];
};

function formatDate(iso: string) {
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

const OVERVIEW_CARDS = [
  { label: "Posts", key: "postsCount" as const, tab: "all-posts" as const },
  { label: "Products", key: "productsCount" as const, tab: "all-products" as const },
  { label: "Pages", key: "pagesCount" as const, tab: "all-pages" as const },
  { label: "Users", key: "usersCount" as const, tab: "users" as const },
  { label: "Categories", key: "categoriesCount" as const, tab: "categories" as const },
  { label: "Tags", key: "tagsCount" as const, tab: "tags" as const },
  { label: "Product categories", key: "productCategoriesCount" as const, tab: "product-categories" as const },
  { label: "Product tags", key: "productTagsCount" as const, tab: "product-tags" as const },
] as const;

const QUICK_ACTIONS = [
  { label: "All posts", tab: "all-posts" as const, primary: true },
  { label: "All products", tab: "all-products" as const, primary: true },
  { label: "All pages", tab: "all-pages" as const, primary: false },
  { label: "Categories", tab: "categories" as const, primary: false },
  { label: "Product categories", tab: "product-categories" as const, primary: false },
  { label: "Tags", tab: "tags" as const, primary: false },
  { label: "Product tags", tab: "product-tags" as const, primary: false },
  { label: "Settings", tab: "general" as const, primary: false },
  { label: "Users", tab: "users" as const, primary: false },
] as const;

export default function DashboardTab() {
  const { setActiveTabId } = useAdminTab();
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/dashboard`);
      if (!res.ok) throw new Error("Failed to load dashboard");
      return res.json() as Promise<DashboardStats>;
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading dashboard…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-6 text-red-600">
        Error: {(error as Error).message}
      </div>
    );
  }

  const stats = data!;
  const recentPosts = stats.recentPosts ?? [];
  const recentProducts = stats.recentProducts ?? [];

  return (
    <div className="p-6 w-full">
      <h1 className="text-2xl font-semibold mb-6">Dashboard</h1>

      <section className="mb-8">
        <h2 className="text-sm font-medium text-gray-600 mb-3">Overview</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
          {OVERVIEW_CARDS.map(({ label, key, tab }) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTabId(tab)}
              className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:border-blue-300 hover:shadow-sm transition"
            >
              <p className="text-2xl font-semibold text-gray-900">
                {typeof stats[key] === "number" ? stats[key] : 0}
              </p>
              <p className="text-sm text-gray-600">{label}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-sm font-medium text-gray-600 mb-3">Quick actions</h2>
        <div className="flex flex-wrap gap-2 bg-white border border-gray-200 rounded-lg p-4">
          {QUICK_ACTIONS.map(({ label, tab, primary }) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTabId(tab)}
              className={
                primary
                  ? "px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm"
                  : "px-4 py-2 bg-gray-100 text-gray-800 rounded-md hover:bg-gray-200 text-sm"
              }
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-8">
        <section>
          <h2 className="text-sm font-medium text-gray-600 mb-3">Recent posts</h2>
          {recentPosts.length === 0 ? (
            <p className="text-gray-500 text-sm">No posts yet.</p>
          ) : (
            <ul className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100 overflow-hidden">
              {recentPosts.map((p) => (
                <li key={p._id} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-gray-50">
                  <span className="font-medium text-gray-900 truncate min-w-0">{p.title}</span>
                  <span className="text-xs text-gray-500 shrink-0">
                    {formatDate(p.updatedAt)} · {p.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTabId("all-posts")}
                    className="text-blue-600 hover:underline text-sm shrink-0"
                  >
                    Edit
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-sm font-medium text-gray-600 mb-3">Recent products</h2>
          {recentProducts.length === 0 ? (
            <p className="text-gray-500 text-sm">No products yet.</p>
          ) : (
            <ul className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100 overflow-hidden">
              {recentProducts.map((p) => (
                <li key={p._id} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-gray-50">
                  <span className="font-medium text-gray-900 truncate min-w-0">{p.title}</span>
                  <span className="text-xs text-gray-500 shrink-0">
                    {formatDate(p.updatedAt)} · {p.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTabId("all-products")}
                    className="text-blue-600 hover:underline text-sm shrink-0"
                  >
                    Edit
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
