import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";

/**
 * Call this route periodically (e.g. via cron every minute) to auto-publish
 * posts that are scheduled and whose scheduledAt time has passed.
 * GET or POST /api/admin/posts/publish-scheduled
 */
export async function GET() {
  return runPublishScheduled();
}

export async function POST() {
  return runPublishScheduled();
}

async function runPublishScheduled() {
  try {
    await dbConnect();
    const now = new Date();
    const result = await Post.updateMany(
      { status: "scheduled", scheduledAt: { $lte: now } },
      { $set: { status: "published", scheduledAt: null } }
    );
    return NextResponse.json(
      { message: "Scheduled posts processed", modifiedCount: result.modifiedCount },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
