import { NextResponse } from "next/server";
import { cookie_header, same_origin } from "@/lib/server/session";
import { json_error, no_store } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!same_origin(req)) return json_error("Forbidden.", 403);
  const res = NextResponse.json({ ok: true }, { headers: no_store });
  res.headers.append("Set-Cookie", cookie_header("", 0));
  return res;
}
