import { NextResponse } from "next/server";
import { is_limited } from "@/lib/rate_limit";
import { check_login, cookie_header, make_token, SESSION_HOURS, same_origin } from "@/lib/server/session";
import { client_ip, json_error, no_store } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!same_origin(req)) return json_error("Forbidden.", 403);
  if (await is_limited(`login:${client_ip(req)}`)) return json_error("Too many attempts. Please try again later.", 429);
  let email = "";
  let password = "";
  try {
    const raw = await req.text();
    if (raw.length > 2000) return json_error("Invalid request.", 400);
    const data = JSON.parse(raw);
    email = typeof data?.email === "string" ? data.email : "";
    password = typeof data?.password === "string" ? data.password : "";
  } catch {
    return json_error("Invalid request.", 400);
  }
  if (!email || !password || password.length > 200) return json_error("Invalid credentials.", 401);
  let ok = false;
  try {
    ok = check_login(email, password);
  } catch {
    return json_error("Login is not configured.", 500);
  }
  if (!ok) return json_error("Invalid credentials.", 401);
  const res = NextResponse.json({ ok: true }, { headers: no_store });
  res.headers.append("Set-Cookie", cookie_header(make_token(), SESSION_HOURS));
  return res;
}
