"use client";

import { API } from "@/config";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import toast from "react-hot-toast";

const PLACEHOLDER = "/images/default-avatar.png";

type CloudinaryImage = { id: string; url: string };

export type FeaturedImagePickerProps = {
  value: string;
  onChange: (url: string) => void;
  folder: "posts" | "categories" | "tags" | "pages" | "settings" | "products" | "product-categories" | "product-tags";
  label?: string;
  required?: boolean;
};

export default function FeaturedImagePicker({
  value,
  onChange,
  folder,
  label = "Featured image (required)",
  required = true,
}: FeaturedImagePickerProps) {
  const radioName = useId();
  const [imageSource, setImageSource] = useState<"upload" | "library">("upload");
  const [libraryImages, setLibraryImages] = useState<CloudinaryImage[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchLibraryImages = async () => {
    setLibraryLoading(true);
    try {
      const response = await fetch(`${API}/admin/upload?folder=${folder}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Failed to load images");
      setLibraryImages(data.images ?? []);
    } catch (err) {
      toast.error((err as Error).message);
      setLibraryImages([]);
    } finally {
      setLibraryLoading(false);
    }
  };

  useEffect(() => {
    if (imageSource === "library" && libraryImages.length === 0) {
      fetchLibraryImages();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only fetch when switching to library
  }, [imageSource]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) {
      toast.error("Please select an image file (e.g. JPG, PNG)");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("file", file);
      const response = await fetch(`${API}/admin/upload?folder=${folder}`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error ?? "Upload failed");
        return;
      }
      onChange(data.url);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const displayImage = value && value.trim() !== "" ? value : PLACEHOLDER;

  return (
    <div className="form-group">
      <label className="block text-sm text-gray-600 mb-2 font-bold">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <div className="flex gap-4 mb-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name={radioName}
            checked={imageSource === "upload"}
            onChange={() => setImageSource("upload")}
            className="rounded-full"
          />
          <span className="text-sm">Upload</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name={radioName}
            checked={imageSource === "library"}
            onChange={() => setImageSource("library")}
            className="rounded-full"
          />
          <span className="text-sm">Choose from Cloudinary</span>
        </label>
      </div>
      {imageSource === "upload" && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="w-full p-2 border border-gray-300 rounded-md"
            onChange={handleFileChange}
            disabled={uploading}
          />
          {uploading && <p className="text-sm text-gray-500 mt-1">Uploading…</p>}
        </>
      )}
      {imageSource === "library" && (
        <div className="border border-gray-300 rounded-md p-3 max-h-48 overflow-y-auto bg-gray-50">
          {libraryLoading ? (
            <p className="text-sm text-gray-500 text-center py-4">Loading images…</p>
          ) : libraryImages.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">No images. Upload one first.</p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {libraryImages.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    onChange(img.url);
                    toast.success("Image selected");
                  }}
                  className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                    value === img.url ? "border-blue-500 ring-2 ring-blue-200" : "border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={fetchLibraryImages} disabled={libraryLoading} className="mt-2 text-sm text-blue-600 hover:underline disabled:opacity-50" >
            Refresh list
          </button>
        </div>
      )}
      <div className="mt-2 flex items-center gap-3">
        <Image src={displayImage} alt="Featured" loading="lazy" width={80} height={80} className="rounded-lg object-cover border border-gray-200" />
        <div className="flex flex-col gap-1">
          <span className="text-sm text-gray-500">Selected</span>
          <button type="button" onClick={() => {
              if (value && value.trim() !== "") {
                onChange("");
                toast.success("Image removed");
              }
            }}
            disabled={!value || value.trim() === ""}
            className="text-sm text-red-600 hover:text-red-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline" >
            Remove image
          </button>
        </div>
      </div>
    </div>
  );
}
