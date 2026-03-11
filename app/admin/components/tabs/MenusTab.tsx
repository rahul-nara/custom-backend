"use client";

import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type MenuItem = {
  _id?: string;
  label: string;
  url: string;
  order: number;
  openInNewTab?: boolean;
  children?: MenuItem[];
};

type Menu = {
  _id: string;
  name: string;
  location: "header" | "footer" | "quick";
  items: MenuItem[];
  createdAt?: string;
  updatedAt?: string;
};

const LOCATIONS: { value: Menu["location"]; label: string }[] = [
  { value: "header", label: "Header" },
  { value: "footer", label: "Footer" },
  { value: "quick", label: "Quick links" },
];

function pathToId(path: number[]): string {
  return path.join("-");
}

function idToPath(id: string): number[] {
  return id.split("-").map(Number);
}

function getItemAtPath(items: MenuItem[], path: number[]): MenuItem | null {
  if (path.length === 0) return null;
  let current: MenuItem[] = items;
  for (let i = 0; i < path.length - 1; i++) {
    const idx = path[i];
    const next = current[idx]?.children;
    if (!next) return null;
    current = next;
  }
  const last = path[path.length - 1];
  return current[last] ?? null;
}

function getSiblingsAtPath(items: MenuItem[], path: number[]): MenuItem[] {
  if (path.length === 0) return items;
  const parent = getItemAtPath(items, path.slice(0, -1));
  return parent?.children ?? [];
}

function reorderSiblings(
  items: MenuItem[],
  parentPath: number[],
  fromIndex: number,
  toIndex: number
): MenuItem[] {
  if (parentPath.length === 0) {
    return arrayMove(items, fromIndex, toIndex);
  }
  const [first, ...rest] = parentPath;
  return items.map((item, i) =>
    i === first
      ? {
          ...item,
          children: reorderSiblings(item.children ?? [], rest, fromIndex, toIndex),
        }
      : item
  );
}

function updateItemAtPath(
  items: MenuItem[],
  path: number[],
  updater: (item: MenuItem) => MenuItem
): MenuItem[] {
  if (path.length === 0) return items;
  const [first, ...rest] = path;
  return items.map((item, i) =>
    i === first
      ? rest.length === 0
        ? updater(item)
        : { ...item, children: updateItemAtPath(item.children ?? [], rest, updater) }
      : item
  );
}

function addChildAtPath(items: MenuItem[], path: number[]): MenuItem[] {
  const newChild: MenuItem = { label: "", url: "#", order: 0, openInNewTab: false, children: [] };
  if (path.length === 0) {
    return [...items, { ...newChild, order: items.length }];
  }
  return updateItemAtPath(items, path, (item) => ({
    ...item,
    children: [...(item.children ?? []), { ...newChild, order: (item.children?.length ?? 0) }],
  }));
}

function removeAtPath(items: MenuItem[], path: number[]): MenuItem[] {
  if (path.length === 0) return items;
  const [first, ...rest] = path;
  if (rest.length === 0) {
    return items.filter((_, i) => i !== first);
  }
  return items.map((item, i) =>
    i === first ? { ...item, children: removeAtPath(item.children ?? [], rest) } : item
  );
}

function countItems(items: MenuItem[]): number {
  return items.reduce(
    (acc, item) => acc + 1 + countItems(item.children ?? []),
    0
  );
}

function normalizeTreeForSubmit(items: MenuItem[], parentOrder = 0): MenuItem[] {
  return items.map((item, idx) => ({
    label: item.label,
    url: item.url,
    order: idx,
    openInNewTab: !!item.openInNewTab,
    children:
      item.children && item.children.length > 0
        ? normalizeTreeForSubmit(item.children, idx)
        : undefined,
  }));
}

function SortableMenuItemRow({
  item,
  path,
  depth,
  onUpdate,
  onAddChild,
  onRemove,
}: {
  item: MenuItem;
  path: number[];
  depth: number;
  onUpdate: (path: number[], field: keyof MenuItem, value: string | number | boolean) => void;
  onAddChild: (path: number[]) => void;
  onRemove: (path: number[]) => void;
}) {
  const id = pathToId(path);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const hasChildren = (item.children?.length ?? 0) > 0;

  return (
    <div ref={setNodeRef} style={style} className="flex flex-col gap-1">
      <div
        className={`flex flex-wrap items-center gap-2 p-2 rounded-md border bg-white ${
          isDragging ? "opacity-80 shadow-lg z-10 border-blue-400" : "border-gray-200"
        }`}
        style={{ marginLeft: depth * 20 }}
      >
        <button
          type="button"
          className="cursor-grab active:cursor-grabbing touch-none p-1.5 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M7 2a1 1 0 011 1v1h3V3a1 1 0 112 0v1h3a1 1 0 110 2h-3v3a1 1 0 11-2 0V6H8v3a1 1 0 11-2 0V6H4a1 1 0 010-2h3V3a1 1 0 011-1zM4 14a1 1 0 011 1v2h2a1 1 0 110 2H5a1 1 0 01-1-1v-2a1 1 0 011-1zm12 0a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 110-2h2v-2a1 1 0 011-1z" />
          </svg>
        </button>
        <input
          type="text"
          className="flex-1 min-w-[100px] p-1.5 border border-gray-300 rounded text-sm"
          value={item.label}
          onChange={(e) => onUpdate(path, "label", e.target.value)}
          placeholder="Label"
        />
        <input
          type="text"
          className="flex-1 min-w-[120px] p-1.5 border border-gray-300 rounded text-sm"
          value={item.url}
          onChange={(e) => onUpdate(path, "url", e.target.value)}
          placeholder="/ or https://..."
        />
        <label className="flex items-center gap-1 text-sm text-gray-600 whitespace-nowrap">
          <input
            type="checkbox"
            checked={!!item.openInNewTab}
            onChange={(e) => onUpdate(path, "openInNewTab", e.target.checked)}
          />
          New tab
        </label>
        <button
          type="button"
          onClick={() => onAddChild(path)}
          className="text-sm text-blue-600 hover:underline whitespace-nowrap"
        >
          + Submenu
        </button>
        <button
          type="button"
          onClick={() => onRemove(path)}
          className="p-1 text-red-600 hover:bg-red-50 rounded text-sm"
        >
          Remove
        </button>
      </div>
      {hasChildren && (
        <div className="pl-2 space-y-1 border-l-2 border-gray-200 ml-2">
          <SortableMenuLevel
            items={item.children!}
            parentPath={path}
            depth={depth + 1}
            onUpdate={onUpdate}
            onAddChild={onAddChild}
            onRemove={onRemove}
          />
        </div>
      )}
    </div>
  );
}

function SortableMenuLevel({
  items,
  parentPath,
  depth,
  onUpdate,
  onAddChild,
  onRemove,
}: {
  items: MenuItem[];
  parentPath: number[];
  depth: number;
  onUpdate: (path: number[], field: keyof MenuItem, value: string | number | boolean) => void;
  onAddChild: (path: number[]) => void;
  onRemove: (path: number[]) => void;
}) {
  const ids = items.map((_, i) => pathToId([...parentPath, i]));
  return (
    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
      {items.map((item, i) => {
        const path = [...parentPath, i];
        return (
          <SortableMenuItemRow
            key={pathToId(path)}
            item={item}
            path={path}
            depth={depth}
            onUpdate={onUpdate}
            onAddChild={onAddChild}
            onRemove={onRemove}
          />
        );
      })}
    </SortableContext>
  );
}

export default function MenusTab() {
  const queryClient = useQueryClient();
  const [formView, setFormView] = useState<"create" | Menu | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: menus = [], isLoading, error } = useQuery({
    queryKey: ["menus"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/menus`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch menus");
      }
      const data = await res.json();
      return (data.menus ?? []) as Menu[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/admin/menus/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to delete");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menus"] });
      setDeleteConfirmId(null);
      toast.success("Menu deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading menus…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 text-red-600">Error: {(error as Error).message}</div>
    );
  }

  if (formView) {
    const editingMenu = formView === "create" ? null : formView;
    return (
      <div className="p-4">
        <MenuForm
          key={editingMenu?._id ?? "create"}
          menu={editingMenu}
          onBack={() => setFormView(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["menus"] });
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
          <h1 className="text-2xl font-semibold mb-1">Menus</h1>
          <p className="text-gray-600">
            Manage header, footer, and quick link menus. Drag to reorder; add sub-menus for multi-level.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormView("create")}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
        >
          Create menu
        </button>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm bg-white">
          <thead className="border-b border-gray-200">
            <tr>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Name</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Location</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Items</th>
              <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {menus.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-500">
                  No menus yet. Create one for header, footer, or quick links.
                </td>
              </tr>
            ) : (
              menus.map((menu) => (
                <tr key={menu._id} className="border-b border-gray-100 hover:bg-gray-50/50">
                  <td className="py-3 px-4 font-medium">{menu.name}</td>
                  <td className="py-3 px-4 text-gray-600 capitalize">{menu.location}</td>
                  <td className="py-3 px-4 text-gray-600">{countItems(menu.items ?? [])} links</td>
                  <td className="py-3 px-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormView(menu)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Edit
                    </button>
                    {deleteConfirmId === menu._id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(menu._id)}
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
                        onClick={() => setDeleteConfirmId(menu._id)}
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

function MenuForm({
  menu,
  onBack,
  onSuccess,
}: {
  menu: Menu | null;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const normalize = (items: MenuItem[]): MenuItem[] =>
    items.map((item, idx) => ({
      ...item,
      order: idx,
      children:
        item.children && item.children.length > 0
          ? normalize(item.children)
          : undefined,
    }));

  const [name, setName] = useState(menu?.name ?? "");
  const [location, setLocation] = useState<Menu["location"]>(menu?.location ?? "header");
  const [items, setItems] = useState<MenuItem[]>(
    menu?.items?.length
      ? normalize(
          menu.items.map((i) => ({
            ...i,
            order: typeof i.order === "number" ? i.order : 0,
            children: i.children ?? undefined,
          }))
        )
      : []
  );
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activePath = idToPath(String(active.id));
    const overPath = idToPath(String(over.id));
    const activeParent = activePath.slice(0, -1);
    const overParent = overPath.slice(0, -1);
    const parentKey = activeParent.join(",");
    const overParentKey = overParent.join(",");
    if (parentKey !== overParentKey) return;
    const fromIndex = activePath[activePath.length - 1];
    const toIndex = overPath[overPath.length - 1];
    setItems((prev) => reorderSiblings(prev, activeParent, fromIndex, toIndex));
  };

  const updateItem = (path: number[], field: keyof MenuItem, value: string | number | boolean) => {
    setItems((prev) =>
      updateItemAtPath(prev, path, (item) => ({ ...item, [field]: value }))
    );
  };

  const addItem = () => {
    setItems((prev) => [...prev, { label: "", url: "#", order: prev.length, openInNewTab: false, children: [] }]);
  };

  const addChild = (path: number[]) => {
    setItems((prev) => addChildAtPath(prev, path));
  };

  const removeItem = (path: number[]) => {
    setItems((prev) => removeAtPath(prev, path));
  };

  const payload = {
    name: name.trim(),
    location,
    items: normalizeTreeForSubmit(items),
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/admin/menus`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create");
      return data;
    },
    onSuccess: () => {
      toast.success("Menu created");
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!menu) return;
      const res = await fetch(`${API}/admin/menus/${menu._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      return data;
    },
    onSuccess: () => {
      toast.success("Menu updated");
      queryClient.invalidateQueries({ queryKey: ["menus"] });
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const isEdit = !!menu;
  const submit = () => {
    if (!name.trim()) {
      toast.error("Menu name is required");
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
        <h2 className="text-xl font-semibold">{isEdit ? "Edit menu" : "Create menu"}</h2>
      </div>

      <div className="space-y-4 max-w-3xl">
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">Menu name (required)</label>
          <input
            type="text"
            className="w-full p-2 border border-gray-300 rounded-md"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Main navigation"
            required
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1 font-bold">Location</label>
          <select
            className="w-full p-2 border border-gray-300 rounded-md"
            value={location}
            onChange={(e) => setLocation(e.target.value as Menu["location"])}
          >
            {LOCATIONS.map((loc) => (
              <option key={loc.value} value={loc.value}>
                {loc.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm text-gray-600 font-bold">Menu items (drag to reorder)</label>
            <button
              type="button"
              onClick={addItem}
              className="text-sm text-blue-600 hover:underline"
            >
              + Add item
            </button>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <div className="space-y-2 border border-gray-200 rounded-lg p-3 bg-gray-50/50">
              {items.length === 0 ? (
                <p className="text-sm text-gray-500 py-2">
                  No items. Add links or use &quot;+ Submenu&quot; for multi-level menus.
                </p>
              ) : (
                <SortableMenuLevel
                  items={items}
                  parentPath={[]}
                  depth={0}
                  onUpdate={updateItem}
                  onAddChild={addChild}
                  onRemove={removeItem}
                />
              )}
            </div>
          </DndContext>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={submit}
            disabled={pending || !name.trim()}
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
