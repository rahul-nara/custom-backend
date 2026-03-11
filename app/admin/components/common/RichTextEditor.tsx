"use client";

import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CiLink } from "react-icons/ci";
import {
  MdOutlineCode,
  MdOutlineFormatListBulleted,
  MdOutlineFormatListNumbered,
  MdOutlineFormatQuote,
  MdOutlineImage,
  MdOutlineRedo,
  MdOutlineUndo,
} from "react-icons/md";
import toast from "react-hot-toast";
import { API } from "@/config";

export type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
};

const BLOCK_OPTIONS = [
  { value: "paragraph", label: "Paragraph" },
  { value: "heading1", label: "Heading 1" },
  { value: "heading2", label: "Heading 2" },
  { value: "heading3", label: "Heading 3" },
  { value: "heading4", label: "Heading 4" },
  { value: "heading5", label: "Heading 5" },
  { value: "heading6", label: "Heading 6" },
] as const;

type EditorInstance = { isActive: (name: string, attrs?: { level?: number }) => boolean } | null;

function getCurrentBlockValue(editor: EditorInstance): string {
  if (!editor) return "paragraph";
  if (editor.isActive("heading", { level: 1 })) return "heading1";
  if (editor.isActive("heading", { level: 2 })) return "heading2";
  if (editor.isActive("heading", { level: 3 })) return "heading3";
  if (editor.isActive("heading", { level: 4 })) return "heading4";
  if (editor.isActive("heading", { level: 5 })) return "heading5";
  if (editor.isActive("heading", { level: 6 })) return "heading6";
  return "paragraph";
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Start writing…",
  minHeight = "300px",
}: RichTextEditorProps) {
  const [viewMode, setViewMode] = useState<"visual" | "text">("visual");
  const [textModeValue, setTextModeValue] = useState("");
  const [, setSelectionTick] = useState(0);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
  const [cloudinaryImages, setCloudinaryImages] = useState<{ id: string; url: string }[]>([]);
  const [cloudinaryLoading, setCloudinaryLoading] = useState(false);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  const CLOUDINARY_FOLDER = "posts";

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: { class: "rounded max-w-full h-auto" },
      }),
    ],
    content: value || "",
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "min-h-[200px] p-3 outline-none text-sm [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_h4]:text-base [&_h4]:font-bold [&_h5]:text-sm [&_h5]:font-bold [&_h6]:text-xs [&_h6]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-gray-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_pre]:bg-gray-100 [&_pre]:p-3 [&_pre]:rounded [&_pre]:overflow-x-auto [&_a]:text-blue-600 [&_a]:underline [&_a]:cursor-pointer [&_img]:rounded [&_img]:max-w-full [&_img]:h-auto [&_img]:block",
      },
    },
  });

  const setContent = useCallback(
    (html: string) => {
      if (editor && html !== editor.getHTML()) {
        editor.commands.setContent(html);
      }
    },
    [editor]
  );

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      setContent(value || "");
    }
  }, [value, editor, setContent]);

  useEffect(() => {
    if (!editor) return;
    const onSelectionUpdate = () => setSelectionTick((t) => t + 1);
    editor.on("selectionUpdate", onSelectionUpdate);
    return () => {
      editor.off("selectionUpdate", onSelectionUpdate);
    };
  }, [editor]);

  const currentBlock = editor ? getCurrentBlockValue(editor) : "paragraph";

  const handleBlockChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const v = e.target.value;
      if (!editor) return;
      if (v === "paragraph") {
        editor.chain().focus().setParagraph().run();
      } else if (v.startsWith("heading")) {
        const level = parseInt(v.replace("heading", ""), 10) as 1 | 2 | 3 | 4 | 5 | 6;
        editor.chain().focus().setHeading({ level }).run();
      }
    },
    [editor]
  );

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Enter URL", previousUrl || "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    const href = url.startsWith("http") ? url : `https://${url}`;
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  }, [editor]);

  const insertImageByUrl = useCallback(
    (url: string) => {
      if (!editor || !url.trim()) return;
      const src = url.startsWith("http") ? url : `https://${url}`;
      editor.chain().focus().setImage({ src }).run();
      setImageUrlInput("");
      setShowImageModal(false);
    },
    [editor]
  );

  const handleImageFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file || !file.type.startsWith("image/")) {
        toast.error("Please select an image file (e.g. JPG, PNG)");
        return;
      }
      if (!editor) return;
      setImageUploading(true);
      try {
        const formData = new FormData();
        formData.set("file", file);
        const response = await fetch(`${API}/admin/upload?folder=posts`, {
          method: "POST",
          body: formData,
        });
        const data = await response.json();
        if (!response.ok) {
          toast.error(data.error ?? "Upload failed");
          return;
        }
        editor.chain().focus().setImage({ src: data.url }).run();
        toast.success("Image inserted");
        setShowImageModal(false);
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        setImageUploading(false);
      }
    },
    [editor]
  );

  const fetchCloudinaryImages = useCallback(async () => {
    setCloudinaryLoading(true);
    try {
      const response = await fetch(`${API}/admin/upload?folder=${CLOUDINARY_FOLDER}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Failed to load images");
      setCloudinaryImages(data.images ?? []);
    } catch (err) {
      toast.error((err as Error).message);
      setCloudinaryImages([]);
    } finally {
      setCloudinaryLoading(false);
    }
  }, []);

  const openImageModal = useCallback(() => {
    setImageUrlInput("");
    setShowImageModal(true);
    setCloudinaryImages([]);
    fetchCloudinaryImages();
    setTimeout(() => imageFileInputRef.current?.focus(), 0);
  }, [fetchCloudinaryImages]);

  const insertImageFromCloudinary = useCallback(
    (url: string) => {
      if (!editor) return;
      editor.chain().focus().setImage({ src: url }).run();
      setShowImageModal(false);
    },
    [editor]
  );

  const switchToTextMode = useCallback(() => {
    setTextModeValue(editor ? editor.getHTML() : value || "");
    setViewMode("text");
  }, [editor, value]);

  const switchToVisualMode = useCallback(() => {
    const html = textModeValue.trim() || "";
    onChange(html);
    if (editor) editor.commands.setContent(html);
    setViewMode("visual");
  }, [editor, textModeValue, onChange]);

  if (!editor) {
    return (
      <div
        className="w-full border border-gray-300 rounded-md bg-gray-50 animate-pulse"
        style={{ minHeight }}
      />
    );
  }

  return (
    <div className="border border-gray-300 rounded-md overflow-hidden bg-white">
      <div className="border-b border-gray-200 bg-gray-50 px-2 py-1 flex flex-wrap items-center gap-1">
        {/* Visual / Text tabs */}
        <div className="flex rounded overflow-hidden border border-gray-300 mr-2">
          <button
            type="button"
            onClick={() => setViewMode("visual")}
            className={`px-3 py-1 text-sm ${viewMode === "visual" ? "bg-gray-300 font-medium" : "bg-white hover:bg-gray-100"}`}
          >
            Visual
          </button>
          <button
            type="button"
            onClick={viewMode === "text" ? undefined : switchToTextMode}
            className={`px-3 py-1 text-sm ${viewMode === "text" ? "bg-gray-300 font-medium" : "bg-white hover:bg-gray-100"}`}
          >
            Text
          </button>
        </div>
        <span className="w-px h-5 bg-gray-300" />

        {viewMode === "visual" && (
          <>
            {/* Block format select */}
            <select
              value={currentBlock}
              onChange={handleBlockChange}
              className="px-2 py-1 rounded text-sm border border-gray-300 bg-white min-w-[120px]"
              title="Block format"
            >
              {BLOCK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="w-px h-5 bg-gray-300 mx-1" />
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`px-2 py-1 rounded text-sm font-medium ${
                editor.isActive("bold") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Bold"
            >
              B
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`px-2 py-1 rounded text-sm italic ${
                editor.isActive("italic") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Italic"
            >
              I
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={`px-2 py-1 rounded text-sm line-through ${
                editor.isActive("strike") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Strikethrough"
            >
              S
            </button>
            <button
              type="button"
              onClick={setLink}
              className={`px-2 py-1 rounded text-sm ${
                editor.isActive("link") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Insert/edit link"
            ><CiLink className="text-[22px]" /></button>
            <div className="relative inline-block">
              <button
                type="button"
                onClick={openImageModal}
                className="px-2 py-1 rounded text-sm hover:bg-gray-200"
                title="Insert image"
              >
                <MdOutlineImage className="text-[22px]" />
              </button>
              {showImageModal && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    aria-hidden
                    onClick={() => setShowImageModal(false)}
                  />
                  <div className="absolute left-0 top-full mt-1 z-20 w-80 rounded-md border border-gray-200 bg-white p-3 shadow-lg">
                    <p className="text-xs font-medium text-gray-600 mb-2">Image URL</p>
                    <div className="flex gap-2 mb-3">
                      <input
                        type="url"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            insertImageByUrl(imageUrlInput);
                          }
                        }}
                        placeholder="https://…"
                        className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={() => insertImageByUrl(imageUrlInput)}
                        className="px-2 py-1.5 text-sm bg-gray-200 hover:bg-gray-300 rounded"
                      >
                        Insert
                      </button>
                    </div>
                    <p className="text-xs font-medium text-gray-600 mb-2">Or upload</p>
                    <input
                      ref={imageFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageFileSelect}
                      disabled={imageUploading}
                    />
                    <button
                      type="button"
                      onClick={() => imageFileInputRef.current?.click()}
                      disabled={imageUploading}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50 mb-3"
                    >
                      {imageUploading ? "Uploading…" : "Choose image"}
                    </button>
                    <p className="text-xs font-medium text-gray-600 mb-2">Choose from Cloudinary</p>
                    <div className="max-h-40 overflow-y-auto rounded border border-gray-200 bg-gray-50 p-2">
                      {cloudinaryLoading ? (
                        <p className="text-xs text-gray-500 text-center py-4">Loading…</p>
                      ) : cloudinaryImages.length === 0 ? (
                        <p className="text-xs text-gray-500 text-center py-4">No images in library</p>
                      ) : (
                        <div className="grid grid-cols-4 gap-2">
                          {cloudinaryImages.map((img) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => insertImageFromCloudinary(img.url)}
                              className="aspect-square rounded border border-gray-200 overflow-hidden hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={img.url} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
            <span className="w-px h-5 bg-gray-300 mx-1" />
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`px-2 py-1 rounded text-sm ${
                editor.isActive("bulletList") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Bullet list"
            >
              <MdOutlineFormatListBulleted />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`px-2 py-1 rounded text-sm ${
                editor.isActive("orderedList") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Numbered list"
            >
              <MdOutlineFormatListNumbered />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`px-2 py-1 rounded text-sm ${
                editor.isActive("blockquote") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Quote"
            >
              <MdOutlineFormatQuote />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              className={`px-2 py-1 rounded text-sm font-mono ${
                editor.isActive("codeBlock") ? "bg-gray-300" : "hover:bg-gray-200"
              }`}
              title="Code block"
            >
              <MdOutlineCode />
            </button>
            <span className="w-px h-5 bg-gray-300 mx-1" />
            <button
              type="button"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              className="px-2 py-1 rounded text-sm hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Undo"
            >
              <MdOutlineUndo />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              className="px-2 py-1 rounded text-sm hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Redo"
            >
              <MdOutlineRedo />
            </button>
          </>
        )}

        {viewMode === "text" && (
          <button
            type="button"
            onClick={switchToVisualMode}
            className="px-2 py-1 rounded text-sm hover:bg-gray-200"
          >
            Update visual
          </button>
        )}
      </div>

      {viewMode === "visual" ? (
        <div style={{ minHeight }}>
          <EditorContent editor={editor} />
        </div>
      ) : (
        <textarea
          value={textModeValue}
          onChange={(e) => setTextModeValue(e.target.value)}
          placeholder={placeholder || "HTML content…"}
          className="w-full p-3 font-mono text-sm border-0 outline-none resize-y bg-gray-50 min-h-[200px]"
          style={{ minHeight }}
          spellCheck={false}
        />
      )}
    </div>
  );
}
