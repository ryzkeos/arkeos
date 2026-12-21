import { neon } from "@neondatabase/serverless";
import { put } from "@vercel/blob";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : "";
};
const from = flag("--from").replace(/\/?$/, "/");
const to = (flag("--to") || process.env.NEXT_PUBLIC_BLOB_URL || "").replace(/\/$/, "");
const dry = args.includes("--dry");

if (!flag("--from") || !to || !process.env.DATABASE_URL || (!dry && !process.env.BLOB_READ_WRITE_TOKEN)) {
  console.error("usage: DATABASE_URL=... BLOB_READ_WRITE_TOKEN=... node scripts/migrate_media.mjs --from <old public media url prefix> --to <blob store url> [--dry]");
  console.error("example prefix: https://xyz.supabase.co/storage/v1/object/public/media/");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const targets = [
  ["site_settings", "key", ["value"]],
  ["projects", "id", ["media", "url"]],
  ["services", "id", ["icon_url", "cinema_url"]],
];

const escape = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pattern = new RegExp(`${escape}[^\\s"'<>)\\\\?]+`, "g");
const done = new Map();

async function move(url) {
  if (done.has(url)) return done.get(url);
  let path = url.slice(from.length);
  try { path = decodeURIComponent(path); } catch {}
  const next = `${to}/${path}`;
  if (!dry) {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`skip ${url} (${res.status})`);
      done.set(url, url);
      return url;
    }
    await put(path, await res.blob(), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: res.headers.get("content-type") || undefined,
    });
  }
  console.log(`${dry ? "would move" : "moved"} ${path}`);
  done.set(url, next);
  return next;
}

async function rewrite(value) {
  if (typeof value !== "string") return value;
  const found = value.match(pattern);
  if (!found) return value;
  let out = value;
  for (const url of new Set(found)) out = out.split(url).join(await move(url));
  return out;
}

for (const [table, key, columns] of targets) {
  const rows = await sql.query(`select ${key}, ${columns.join(", ")} from ${table}`);
  for (const row of rows) {
    const changes = {};
    for (const col of columns) {
      const next = await rewrite(row[col]);
      if (next !== row[col]) changes[col] = next;
    }
    const names = Object.keys(changes);
    if (!names.length || dry) continue;
    const sets = names.map((n, i) => `${n} = $${i + 1}`).join(", ");
    await sql.query(`update ${table} set ${sets} where ${key} = $${names.length + 1}`, [...names.map((n) => changes[n]), row[key]]);
  }
}
console.log(dry ? "dry run finished" : "done");
