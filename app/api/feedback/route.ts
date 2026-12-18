import { NextResponse, after } from "next/server";
import { dbInsert } from "@/lib/db";
import { notify_review } from "@/lib/notify";
import { is_limited } from "@/lib/rate_limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_CHARS = 10000;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const clean = (value: unknown) => (typeof value === "string" ? value.replace(CONTROL_CHARS, "").trim() : "");

export async function POST(req: Request) {
  let raw = "";
  try {
    raw = await req.text();
  } catch {
    return fail("Invalid request.", 400);
  }
  if (raw.length > MAX_BODY_CHARS) return fail("Request too large.", 413);

  let data: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("shape");
    data = parsed as Record<string, unknown>;
  } catch {
    return fail("Invalid request.", 400);
  }

  if (clean(data.website)) return NextResponse.json({ ok: true });

  if (await is_limited(`feedback:${clientIp(req)}`)) return fail("Too many requests. Please try again later.", 429);

  const name = clean(data.name);
  const role = clean(data.role);
  const company = clean(data.company);
  const project = clean(data.project);
  const quote = clean(data.quote);
  const rating = typeof data.rating === "number" ? data.rating : Number(clean(data.rating));

  if (!name || name.length > 100) return fail("Please enter a valid name.", 400);
  if (role.length > 100 || company.length > 100 || project.length > 100) return fail("One of the fields is too long.", 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail("Please choose a rating from 1 to 5.", 400);
  if (!quote || quote.length > 1000) return fail("Please enter a valid review.", 400);

  try {
    await dbInsert("testimonials", {
      name,
      role,
      company,
      project: project || null,
      quote,
      rating,
      status: "pending",
      featured: false,
      sort_order: 0,
    });
  } catch {
    return fail("Could not send your review. Please try again later.", 502);
  }

  after(() => notify_review({ name, rating, quote }));

  return NextResponse.json({ ok: true });
}
