import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { is_admin, same_origin } from "@/lib/server/session";
import { json_error } from "@/lib/server/http";
import { PATH_RE } from "@/lib/server/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 500 * 1024 * 1024;
const TYPES = ["image/*", "video/*", "audio/*", "application/pdf", "application/octet-stream"];

export async function POST(req: Request) {
  let body: HandleUploadBody;
  try {
    body = (await req.json()) as HandleUploadBody;
  } catch {
    return json_error("Invalid request.", 400);
  }
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname: string) => {
        if (!same_origin(req) || !is_admin(req)) throw new Error("Unauthorized.");
        if (!PATH_RE.test(pathname) || pathname.includes("..") || pathname.startsWith("backups/")) throw new Error("Invalid path.");
        return {
          allowedContentTypes: TYPES,
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: false,
          allowOverwrite: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch {
    return json_error("Upload could not be started.", 400);
  }
}
