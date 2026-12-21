import { NextResponse } from "next/server";
import { copy, del, list } from "@vercel/blob";
import { is_admin, same_origin } from "@/lib/server/session";
import { json_error, no_store } from "@/lib/server/http";
import { BACKUP_DIR, blob_path, PATH_RE, split_slot } from "@/lib/server/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function backups_for(folder: string, base: string) {
  const prefix = `${BACKUP_DIR}/${folder}/${base}.`;
  const out = await list({ prefix, limit: 20 });
  return out.blobs.filter((b: { pathname: string; url: string }) => b.pathname.startsWith(prefix) && !b.pathname.slice(prefix.length).includes("/"));
}

export async function POST(req: Request) {
  if (!same_origin(req)) return json_error("Forbidden.", 403);
  if (!is_admin(req)) return json_error("Unauthorized.", 401);
  let data: { action?: string; url?: string; folder?: string; base?: string };
  try {
    data = await req.json();
  } catch {
    return json_error("Invalid request.", 400);
  }

  try {
    if (data.action === "find") {
      const folder = String(data.folder ?? "");
      const base = String(data.base ?? "");
      if (!PATH_RE.test(`${folder}/${base}`) || `${folder}${base}`.includes("..")) return NextResponse.json({ url: null }, { headers: no_store });
      const [first] = await backups_for(folder, base);
      return NextResponse.json({ url: first?.url ?? null }, { headers: no_store });
    }

    if (data.action === "backup") {
      const path = blob_path(data.url);
      if (!path || path.startsWith(`${BACKUP_DIR}/`) || !path.includes("/")) return NextResponse.json({ ok: false }, { headers: no_store });
      const { folder, name, base } = split_slot(path);
      const old = await backups_for(folder, base);
      if (old.length) await del(old.map((b: { url: string }) => b.url));
      await copy(`${new URL(data.url as string).origin}/${path}`, `${BACKUP_DIR}/${folder}/${name}`, {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      return NextResponse.json({ ok: true }, { headers: no_store });
    }
  } catch {
    return json_error("Backup failed.", 502);
  }
  return json_error("Invalid request.", 400);
}
