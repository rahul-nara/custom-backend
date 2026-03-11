"use client";

import { API } from "@/config";
import { useMutation } from "@tanstack/react-query";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

const FALLBACK_AVATAR = "/images/default-avatar.png";

export type ProfileFormInitialValues = {
  name: string;
  email: string;
  role: string;
  image?: string;
  description?: string;
};

type CloudinaryImage = { id: string; url: string };

export type ProfileFormProps = {
  userId: string;
  initialValues: ProfileFormInitialValues;
  onSuccess?: () => void | Promise<void>;
  onCancel?: () => void;
  showPreview?: boolean;
  createdAt?: string;
  idPrefix?: string;
  formClassName?: string;
  submitLabel?: string;
};

function formatDate(iso?: string) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function ProfileForm({
  userId,
  initialValues,
  onSuccess,
  onCancel,
  showPreview = false,
  createdAt,
  idPrefix = "",
  formClassName = "",
  submitLabel = "Update Profile",
}: ProfileFormProps) {
  const [name, setName] = useState(initialValues.name ?? "");
  const [email, setEmail] = useState(initialValues.email ?? "");
  const [role, setRole] = useState(initialValues.role ?? "user");
  const [image, setImage] = useState(initialValues.image ?? "");
  const [description, setDescription] = useState(initialValues.description ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imageSource, setImageSource] = useState<"upload" | "library">("upload");
  const [libraryImages, setLibraryImages] = useState<CloudinaryImage[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(initialValues.name ?? "");
    setEmail(initialValues.email ?? "");
    setRole(initialValues.role ?? "user");
    setImage(initialValues.image ?? "");
    setDescription(initialValues.description ?? "");
  }, [initialValues]);

  const fetchLibraryImages = async () => {
    setLibraryLoading(true);
    try {
      const response = await fetch("/api/admin/upload");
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only fetch when switching to library tab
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
      const response = await fetch(`${API}/admin/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error ?? "Upload failed");
        return;
      }
      setImage(data.url);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSelectFromLibrary = (url: string) => {
    setImage(url);
    toast.success("Image selected");
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`${API}/admin/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          name,
          email,
          role,
          image: image || undefined,
          description: description || undefined,
          ...(newPassword && confirmPassword ? { newPassword, confirmPassword } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? data.message ?? "Failed to update profile");
      return data;
    },
    onSuccess: async (data) => {
      toast.success(data.message ?? "Profile updated successfully");
      await onSuccess?.();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const displayImage = image && image.trim() !== "" ? image : FALLBACK_AVATAR;
  const id = (s: string) => (idPrefix ? `${idPrefix}${s}` : s);

  const formContent = (
    <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className={`flex flex-col gap-4 ${formClassName}`}
    >
      <div className="form-group">
        <label htmlFor={id("name")} className="block text-[15px] text-gray-600 mb-2 font-bold">Name (required)</label>
        <input type="text" required className="w-full p-2 border border-gray-300 rounded-md" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor={id("role")} className="block text-[15px] text-gray-600 mb-2 font-bold">Role (required)</label>
        <select id={id("role")} className="w-full p-2 border border-gray-300 rounded-md" value={role} onChange={(e) => setRole(e.target.value)} required>
          <option value="admin">Admin</option>
          <option value="editor">Editor</option>
          <option value="user">User</option>
        </select>
      </div>
      <div className="form-group">
        <label className="block text-[15px] text-gray-600 mb-2 font-bold">Profile image (Cloudinary)</label>
        <div className="flex gap-4 mb-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" required className="rounded-full" name={`${idPrefix}imageSource`} checked={imageSource === "upload"} onChange={() => setImageSource("upload")} />
            <span className="text-sm">Upload new image</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" required className="rounded-full" name={`${idPrefix}imageSource`} checked={imageSource === "library"} onChange={() => setImageSource("library")} /> 
            <span className="text-sm">Choose from Cloudinary</span>
          </label>
        </div>
        {imageSource === "upload" && (
          <>
            <input type="file" accept="image/*" className="w-full p-2 border border-gray-300 rounded-md" ref={fileInputRef} onChange={handleFileChange} disabled={uploading} /> 
            {uploading && <p className="text-sm text-gray-500 mt-1">Uploading…</p>}
          </>
        )}
        {imageSource === "library" && (
          <div className="border border-gray-300 rounded-md p-3 max-h-48 overflow-y-auto bg-gray-50">
            {libraryLoading ? (
              <p className="text-sm text-gray-500 text-center py-4">Loading images…</p>
            ) : libraryImages.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                No images in library. Upload one first.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {libraryImages.map((img) => (
                  <button key={img.id} type="button" className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-colors ${image === img.url ? "border-blue-500 ring-2 ring-blue-200" : "border-gray-200 hover:border-gray-400"}`} onClick={() => handleSelectFromLibrary(img.url)}>
                    <Image src={img.url} alt="Image" fill sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
            <button type="button" onClick={fetchLibraryImages} disabled={libraryLoading} className="mt-2 text-sm text-blue-600 hover:underline disabled:opacity-50" >Refresh list</button>
          </div>
        )}
        <div className="mt-2 flex items-center gap-3">
          <Image src={displayImage} alt={name || "Avatar"} width={80} height={80} className="rounded-full object-cover" />
          <div className="flex flex-col gap-1">
            <span className="text-sm text-gray-500">Current</span>
            <button type="button" onClick={() => {
                if (image && image.trim() !== "") {
                  setImage("");
                  toast.success("Image removed");
                }
              }}
              disabled={!image || image.trim() === ""}
              className="text-sm text-red-600 hover:text-red-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline" >
              Remove image
            </button>
          </div>
        </div>
      </div>
      <div className="form-group">
        <label htmlFor={id("description")} className="block text-[15px] text-gray-600 mb-2 font-bold">Description (optional)</label>
        <textarea id={id("description")} rows={4} className="w-full p-2 border border-gray-300 rounded-md" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter your description" /> 
      </div>
      <div className="form-group">
        <label className="block text-[15px] text-gray-600 mb-2 font-bold">Change password (optional)</label>
        <input type="password" className="w-full p-2 border border-gray-300 rounded-md mb-2" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" />
        <input type="password" className="w-full p-2 border border-gray-300 rounded-md" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={mutation.isPending || !name || !email || !role} className="bg-blue-500 text-white p-2 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2" >
          {mutation.isPending ? "Please wait…" : submitLabel}
        </button>
        {onCancel && <button type="button" onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50" >Cancel</button>}
      </div>
    </form>
  );

  if (showPreview) {
    return (
      <div className="flex flex-row gap-8">
        <div className="w-1/2 bg-white pt-6 pb-8 pl-6 pr-6 rounded-lg">{formContent}</div>
        <div className="w-1/2 bg-white pt-6 pb-8 pl-6 pr-6 rounded-lg">
          <div className="flex flex-col gap-4 border border-gray-300 rounded-md p-4 bg-neutral-50">
            <h2 className="text-lg font-semibold">Preview</h2>
            <div className="flex flex-col gap-3">
              <p className="text-gray-600">
                <strong className="text-sky-500">Name:</strong>{" "}
                <span className="font-medium">
                  {name ? name.charAt(0).toUpperCase() + name.slice(1) : "—"}
                </span>
              </p>
              <p className="text-gray-600">
                <strong className="text-sky-500">Email:</strong> {email || "—"}
              </p>
              <p className="text-gray-600">
                <strong className="text-sky-500">Role:</strong> <span className="capitalize">{role || "—"}</span>
              </p>
              <p className="text-gray-600 flex items-center gap-2">
                <strong className="text-sky-500">Image:</strong>
                <Image
                  src={displayImage}
                  alt={name || "Avatar"}
                  width={80}
                  height={80}
                  className="rounded-full object-cover inline-block"
                />
              </p>
              {createdAt !== undefined && (
                <p className="text-gray-600">
                  <strong className="text-sky-500">Created:</strong> <span className="font-medium">{formatDate(createdAt)}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return formContent;
}
