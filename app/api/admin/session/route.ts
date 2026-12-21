import { NextResponse } from "next/server";
import { is_admin } from "@/lib/server/session";
import { json_error, no_store } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!is_admin(req)) return json_error("Unauthorized.", 401);
  return NextResponse.json({ ok: true }, { headers: no_store });
}
