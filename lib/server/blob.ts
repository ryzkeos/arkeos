export const BLOB_HOST = /\.public\.blob\.vercel-storage\.com$/;
export const BACKUP_DIR = "backups";
export const PATH_RE = /^[a-z0-9][a-z0-9/_.-]{0,160}$/i;

export function blob_path(url: unknown): string | null {
  if (typeof url !== "string") return null;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !BLOB_HOST.test(u.hostname)) return null;
    let path = u.pathname.replace(/^\//, "");
    try { path = decodeURIComponent(path); } catch {}
    return PATH_RE.test(path) && !path.includes("..") ? path : null;
  } catch {
    return null;
  }
}

export function split_slot(path: string) {
  const cut = path.lastIndexOf("/");
  const folder = cut < 0 ? "" : path.slice(0, cut);
  const name = path.slice(cut + 1);
  return { folder, name, base: name.replace(/\.[^.]+$/, "") };
}
