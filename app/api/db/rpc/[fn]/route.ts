import { NextResponse } from "next/server";
import { handle_rpc, RestError } from "@/lib/server/rest";
import { is_admin, same_origin } from "@/lib/server/session";
import { json_error, no_store } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ fn: string }> }) {
  if (!same_origin(req)) return json_error("Forbidden.", 403);
  if (!is_admin(req)) return json_error("Unauthorized.", 401);
  const { fn } = await ctx.params;
  let args: unknown = {};
  try {
    args = JSON.parse((await req.text()) || "{}");
  } catch {
    return json_error("Invalid request.", 400);
  }
  try {
    const res = await handle_rpc(fn, args);
    return NextResponse.json(res.data, { status: res.status, headers: no_store });
  } catch (e) {
    if (e instanceof RestError) return json_error(e.message, e.status);
    return json_error("Server error.", 500);
  }
}
