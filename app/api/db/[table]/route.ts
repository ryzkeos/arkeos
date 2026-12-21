import { NextResponse } from "next/server";
import { handle, RestError, type Method, type Scope } from "@/lib/server/rest";
import { is_admin, same_origin } from "@/lib/server/session";
import { json_error, no_store } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 200_000;

async function run(req: Request, ctx: { params: Promise<{ table: string }> }, method: Method) {
  const { table } = await ctx.params;
  if (method !== "GET" && !same_origin(req)) return json_error("Forbidden.", 403);
  const admin = is_admin(req);
  const scope: Scope = admin ? "admin" : "public";
  let body: unknown;
  if (method === "POST" || method === "PATCH") {
    const text = await req.text();
    if (text.length > MAX_BODY) return json_error("Request too large.", 413);
    try {
      body = JSON.parse(text);
    } catch {
      return json_error("Invalid request.", 400);
    }
  }
  try {
    const query = new URL(req.url).search.replace(/^\?/, "");
    const res = await handle({ scope, method, table, query, body, prefer: req.headers.get("prefer") ?? "" });
    if (res.data === null) return new NextResponse(null, { status: res.status === 201 ? 201 : 204, headers: no_store });
    return NextResponse.json(res.data, { status: res.status, headers: no_store });
  } catch (e) {
    if (e instanceof RestError) return json_error(e.message, e.status);
    return json_error("Server error.", 500);
  }
}

export const GET = (req: Request, ctx: { params: Promise<{ table: string }> }) => run(req, ctx, "GET");
export const POST = (req: Request, ctx: { params: Promise<{ table: string }> }) => run(req, ctx, "POST");
export const PATCH = (req: Request, ctx: { params: Promise<{ table: string }> }) => run(req, ctx, "PATCH");
export const DELETE = (req: Request, ctx: { params: Promise<{ table: string }> }) => run(req, ctx, "DELETE");
