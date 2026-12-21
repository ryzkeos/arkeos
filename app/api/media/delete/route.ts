import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { is_admin, same_origin } from "@/lib/server/session";
import { json_error, no_store } from "@/lib/server/http";
import { blob_path } from "@/lib/server/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!same_origin(req)) return json_error("Forbidden.", 403);
  if (!is_admin(req)) return json_error("Unauthorized.", 401);
  let url: unknown;
  try {
    url = (await req.json())?.url;
  } catch {
    return json_error("Invalid request.", 400);
  }
  const path = blob_path(url);
  if (!path || path.startsWith("backups/")) return json_error("Invalid file.", 400);
  try {
    await del(`${new URL(url as string).origin}/${path}`);
  } catch {
    return json_error("Could not delete the file.", 502);
  }
  return NextResponse.json({ ok: true }, { headers: no_store });
}
