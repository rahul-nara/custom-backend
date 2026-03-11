"use client";

import FeaturedImagePicker from "@/app/admin/components/common/FeaturedImagePicker";
import { API } from "@/config";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Image from "next/image";

type Settings = {
  _id?: string;
  siteTitle: string;
  logo: string;
  favicon?: string;
  metaDescription?: string;
};

export default function GeneralTab() {
  const queryClient = useQueryClient();
  const [siteTitle, setSiteTitle] = useState("");
  const [logo, setLogo] = useState("");
  const [favicon, setFavicon] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const res = await fetch(`${API}/admin/settings`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to load settings");
      }
      const json = await res.json();
      return (json.settings ?? {}) as Settings;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: Partial<Settings>) => {
      const res = await fetch(`${API}/admin/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to save");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Settings saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  useEffect(() => {
    if (data) {
      setTimeout(() => {
        setSiteTitle(data.siteTitle ?? "");
        setLogo(data.logo ?? "");
        setFavicon(data.favicon ?? "");
        setMetaDescription(data.metaDescription ?? "");
      }, 0);
    }
  }, [data]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteTitle.trim()) {
      toast.error("Site title is required");
      return;
    }
    if (!logo.trim()) {
      toast.error("Logo URL is required");
      return;
    }
    updateMutation.mutate({
      siteTitle: siteTitle.trim(),
      logo: logo.trim(),
      favicon: favicon.trim() || undefined,
      metaDescription: metaDescription.trim() || undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading settings…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 text-red-600">Error: {(error as Error).message}</div>
    );
  }

  return (
    <div className="p-4 w-full">
      <h1 className="text-2xl font-semibold mb-4">General</h1>
      <p className="text-gray-600 mb-6">Configure application settings. Site title and logo are required.</p>
      <div className="flex flex-row gap-8">
        <div className="w-1/2 bg-white pt-6 pb-8 pl-6 pr-6 rounded-lg">
          <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="siteTitle" className="block text-[15px] text-gray-700 mb-1 font-bold">
              Site title <span className="text-red-500">*</span>
            </label>
            <input
              id="siteTitle"
              type="text"
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="My Site"
              required
            />
          </div>

          <FeaturedImagePicker
            value={logo}
            onChange={setLogo}
            folder="settings"
            label="Logo (required)"
            required
          />

          <FeaturedImagePicker
            value={favicon}
            onChange={setFavicon}
            folder="settings"
            label="Favicon (optional)"
            required={false}
          />

          <div>
            <label htmlFor="metaDescription" className="block text-[15px] text-gray-700 mb-1 font-bold">
              Meta description (optional)
            </label>
            <textarea
              id="metaDescription"
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Short description for search engines"
            />
          </div>

          <button
            type="submit"
            disabled={updateMutation.isPending || !siteTitle.trim() || !logo.trim()}
            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {updateMutation.isPending ? "Saving…" : "Save settings"}
          </button>
        </form>
        </div>
        <div className="w-1/2 bg-white pt-6 pb-8 pl-6 pr-6 rounded-lg">
          <div className="flex flex-col gap-4 border border-gray-300 rounded-md p-4 bg-neutral-50">
            <h2 className="text-lg font-semibold">Preview</h2>
            <div className="flex flex-col gap-4">
              <p className="text-gray-600 flex items-center gap-2"><strong className="text-sky-500">Title:</strong> {siteTitle}</p>
              <p className="text-gray-600 flex items-center gap-2"><strong className="text-sky-500">Logo:</strong> <Image src={logo || "/images/next.svg"} alt="Logo" width={100} height={100} /></p>
              <p className="text-gray-600 flex items-center gap-2"><strong className="text-sky-500">Favicon:</strong> <Image src={favicon || "/images/next.svg"} alt="Favicon" width={50} height={50} /></p>
              <p className="text-gray-600 flex items-center gap-2"><strong className="text-sky-500">Meta description:</strong> {metaDescription}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
