"use client";

import { useCallback, useState } from "react";

export type CustomFieldsRecord = Record<string, string>;

const emptyPair = { key: "", value: "" };

export default function CustomFieldsEditor({
  value,
  onChange,
  label = "Custom fields",
}: {
  value: CustomFieldsRecord;
  onChange: (v: CustomFieldsRecord) => void;
  label?: string;
}) {
  const entries = Object.entries(value ?? {}).filter(([k]) => k.trim() !== "");
  const [newRow, setNewRow] = useState(emptyPair);

  const setPair = useCallback(
    (index: number, key: string, val: string) => {
      const keys = Object.keys(value ?? {});
      const k = keys[index];
      if (k === undefined) return;
      const next = { ...value };
      if (key !== k) {
        delete next[k];
        if (key.trim()) next[key.trim()] = val;
      } else if (key.trim()) {
        next[key.trim()] = val;
      }
      onChange(next);
    },
    [value, onChange]
  );

  const remove = useCallback(
    (index: number) => {
      const keys = Object.keys(value ?? {}).filter((k) => k.trim() !== "");
      const k = keys[index];
      if (k === undefined) return;
      const next = { ...value };
      delete next[k];
      onChange(next);
    },
    [value, onChange]
  );

  const addNew = useCallback(() => {
    if (!newRow.key.trim()) return;
    onChange({ ...value, [newRow.key.trim()]: newRow.value });
    setNewRow(emptyPair);
  }, [value, onChange, newRow]);

  return (
    <div>
      <label className="block text-sm text-gray-600 mb-2 font-bold">{label}</label>
      <div className="border border-gray-300 rounded-md p-3 bg-gray-50 space-y-2">
        {entries.map(([k, v], i) => (
          <div key={i} className="flex gap-2 items-center flex-wrap">
            <input
              type="text"
              placeholder="Key"
              className="flex-1 min-w-[100px] p-2 border border-gray-300 rounded text-sm"
              value={k}
              onChange={(e) => setPair(i, e.target.value, v)}
            />
            <input
              type="text"
              placeholder="Value"
              className="flex-1 min-w-[100px] p-2 border border-gray-300 rounded text-sm"
              value={v}
              onChange={(e) => setPair(i, k, e.target.value)}
            />
            <button
              type="button"
              onClick={() => remove(i)}
              className="text-red-600 hover:underline text-sm"
            >
              Remove
            </button>
          </div>
        ))}
        <div className="flex gap-2 items-center flex-wrap pt-1">
          <input
            type="text"
            placeholder="Key"
            className="flex-1 min-w-[100px] p-2 border border-gray-300 rounded text-sm"
            value={newRow.key}
            onChange={(e) => setNewRow((r) => ({ ...r, key: e.target.value }))}
          />
          <input
            type="text"
            placeholder="Value"
            className="flex-1 min-w-[100px] p-2 border border-gray-300 rounded text-sm"
            value={newRow.value}
            onChange={(e) => setNewRow((r) => ({ ...r, value: e.target.value }))}
          />
          <button
            type="button"
            onClick={addNew}
            disabled={!newRow.key.trim()}
            className="px-3 py-1.5 bg-gray-200 rounded text-sm hover:bg-gray-300 disabled:opacity-50"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
