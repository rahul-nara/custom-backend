import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import config from "@/config";

const DEFAULT_FOLDER = "users-profile";
const ALLOWED_FOLDERS = ["users-profile", "posts", "categories", "tags", "pages", "settings"];

cloudinary.config({
  cloud_name: config.CLOUDINARY_CLOUD_NAME,
  api_key: config.CLOUDINARY_API_KEY,
  api_secret: config.CLOUDINARY_API_SECRET,
});

function getFolder(request: Request): string {
  const url = new URL(request.url);
  const folder = url.searchParams.get("folder") || DEFAULT_FOLDER;
  return ALLOWED_FOLDERS.includes(folder) ? folder : DEFAULT_FOLDER;
}

export async function GET(request: Request) {
  try {
    if (!config.CLOUDINARY_CLOUD_NAME || !config.CLOUDINARY_API_KEY || !config.CLOUDINARY_API_SECRET) {
      return NextResponse.json(
        { error: "Cloudinary is not configured" },
        { status: 500 }
      );
    }
    const folder = getFolder(request);
    const result = await cloudinary.api.resources({
      type: "upload",
      prefix: `${folder}/`,
      max_results: 50,
      resource_type: "image",
    });
    const images = (result.resources ?? []).map(
      (r: { secure_url: string; public_id: string }) => ({
        url: r.secure_url,
        id: r.public_id,
      })
    );
    return NextResponse.json({ images }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message ?? "Failed to get images" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!config.CLOUDINARY_CLOUD_NAME || !config.CLOUDINARY_API_KEY || !config.CLOUDINARY_API_SECRET) {
      return NextResponse.json(
        { error: "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET to .env" },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file || !file.size) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    const folder = getFolder(request);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder, resource_type: "image" },
          (err, result) => {
            if (err) reject(err);
            else if (result) resolve(result as { secure_url: string });
            else reject(new Error("Upload failed"));
          }
        )
        .end(buffer);
    });

    return NextResponse.json({ url: result.secure_url }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message ?? "Failed to upload image" },
      { status: 500 }
    );
  }
}
