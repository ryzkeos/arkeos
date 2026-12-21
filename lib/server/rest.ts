import { run } from "./neon";

export type Scope = "public" | "admin" | "server";
export type Method = "GET" | "POST" | "PATCH" | "DELETE";
export type RestRequest = { scope: Scope; method: Method; table: string; query: string; body?: unknown; prefer?: string };
export type RestResult = { status: number; data: unknown };

export class RestError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const TABLES = new Set(["site_settings", "projects", "services", "inquiries", "analytics", "testimonials"]);
const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "__count"]);
const PUBLIC_READ: Record<string, string> = {
  site_settings: "",
  projects: `"visible" = true`,
  services: `"visible" = true`,
  testimonials: `"status" = 'approved'`,
};
const PUBLIC_INSERT: Record<string, string[]> = { analytics: ["page", "ref", "session"] };
const MAX_ROWS = 500;
const MAX_INSERT_ROWS = 50;

let columns_cache: Promise<Map<string, Set<string>>> | null = null;

function load_columns(): Promise<Map<string, Set<string>>> {
  if (!columns_cache) {
    columns_cache = run<{ table_name: string; column_name: string }>(
      `select table_name::text as table_name, column_name::text as column_name from information_schema.columns where table_schema = 'public' and table_name::text = any($1::text[])`,
      [Array.from(TABLES)],
    )
      .then((rows) => {
        const map = new Map<string, Set<string>>();
        rows.forEach((r) => {
          if (!map.has(r.table_name)) map.set(r.table_name, new Set());
          map.get(r.table_name)!.add(r.column_name);
        });
        return map;
      })
      .catch((e) => {
        columns_cache = null;
        throw e;
      });
  }
  return columns_cache;
}

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

function need_column(cols: Set<string>, name: string): string {
  if (!cols.has(name)) throw new RestError("Unknown column.");
  return quote(name);
}

function build_where(cols: Set<string>, params: URLSearchParams, args: unknown[], extra: string): string {
  const parts: string[] = [];
  if (extra) parts.push(extra);
  for (const [key, raw] of params) {
    if (RESERVED.has(key)) continue;
    const col = need_column(cols, key);
    const dot = raw.indexOf(".");
    if (dot < 1) throw new RestError("Invalid filter.");
    const op = raw.slice(0, dot);
    const val = raw.slice(dot + 1);
    if (op === "eq" || op === "neq") {
      args.push(val);
      parts.push(`${col} ${op === "eq" ? "=" : "<>"} $${args.length}`);
    } else if (op === "is") {
      if (val === "null") parts.push(`${col} is null`);
      else if (val === "true" || val === "false") parts.push(`${col} is ${val}`);
      else throw new RestError("Invalid filter.");
    } else if (op === "in") {
      const m = /^\((.*)\)$/.exec(val);
      if (!m) throw new RestError("Invalid filter.");
      const list = m[1].split(",").map((v) => v.trim().replace(/^"|"$/g, "")).filter(Boolean).slice(0, 100);
      args.push(list);
      parts.push(`${col} = any($${args.length})`);
    } else {
      throw new RestError("Unsupported filter.");
    }
  }
  return parts.length ? ` where ${parts.join(" and ")}` : "";
}

function build_select(cols: Set<string>, raw: string | null): string {
  if (!raw || raw === "*") return "*";
  const list = raw.split(",").map((c) => c.trim()).filter(Boolean);
  if (!list.length) return "*";
  return list.map((c) => need_column(cols, c)).join(", ");
}

function build_order(cols: Set<string>, raw: string | null): string {
  if (!raw) return "";
  const parts = raw.split(",").map((item) => {
    const [name, dir = "asc", nulls] = item.trim().split(".");
    const col = need_column(cols, name);
    if (dir !== "asc" && dir !== "desc") throw new RestError("Invalid order.");
    const tail = nulls === "nullsfirst" ? " nulls first" : nulls === "nullslast" ? " nulls last" : "";
    return `${col} ${dir}${tail}`;
  });
  return ` order by ${parts.join(", ")}`;
}

function as_int(raw: string | null, max: number): number | null {
  if (raw === null) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) throw new RestError("Invalid number.");
  return Math.min(n, max);
}

function db_error(e: unknown): never {
  if (e instanceof RestError) throw e;
  const code = (e as { code?: string })?.code ?? "";
  if (/^22|^23/.test(code)) throw new RestError("The data was rejected. Check the values and try again.", 400);
  throw new RestError("Database error.", 502);
}

function rows_of(body: unknown): Record<string, unknown>[] {
  const list = Array.isArray(body) ? body : [body];
  if (!list.length || list.length > MAX_INSERT_ROWS) throw new RestError("Invalid body.");
  return list.map((row) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw new RestError("Invalid body.");
    return row as Record<string, unknown>;
  });
}

const clean_value = (v: unknown) => (v === undefined ? null : v);

export async function handle(req: RestRequest): Promise<RestResult> {
  const [table] = req.table.split("?");
  if (!TABLES.has(table)) throw new RestError("Not found.", 404);
  const params = new URLSearchParams(req.query);
  const cols = (await load_columns()).get(table);
  if (!cols) throw new RestError("Not found.", 404);
  const t = quote(table);

  try {
    if (req.method === "GET") {
      let extra = "";
      if (req.scope === "public") {
        if (!(table in PUBLIC_READ)) throw new RestError("Unauthorized.", 401);
        extra = PUBLIC_READ[table];
      }
      const args: unknown[] = [];
      const where = build_where(cols, params, args, extra);
      if (params.get("__count")) {
        const rows = await run<{ n: number }>(`select count(*)::int as n from ${t}${where}`, args);
        return { status: 200, data: { count: rows[0]?.n ?? 0 } };
      }
      const select = build_select(cols, params.get("select"));
      const order = build_order(cols, params.get("order"));
      const limit = as_int(params.get("limit"), MAX_ROWS) ?? MAX_ROWS;
      const offset = as_int(params.get("offset"), 1_000_000) ?? 0;
      const rows = await run<{ data: unknown }>(
        `select coalesce(json_agg(q), '[]'::json) as data from (select ${select} from ${t}${where}${order} limit ${limit} offset ${offset}) q`,
        args,
      );
      return { status: 200, data: rows[0]?.data ?? [] };
    }

    if (req.method === "POST") {
      let rows = rows_of(req.body);
      if (req.scope === "public") rows = rows.map(({ created_at: _ignored, ...rest }) => rest);
      let allowed: Set<string> = cols;
      if (req.scope === "public") {
        const list = PUBLIC_INSERT[table];
        if (!list) throw new RestError("Unauthorized.", 401);
        allowed = new Set(list);
      }
      const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r).filter((k) => r[k] !== undefined))));
      if (!keys.length) throw new RestError("Invalid body.");
      keys.forEach((k) => {
        if (!allowed.has(k) || !cols.has(k)) throw new RestError("Unknown column.");
      });
      const args: unknown[] = [];
      const tuples = rows.map((r) => {
        const cells = keys.map((k) => {
          if (r[k] === undefined) return "default";
          args.push(clean_value(r[k]));
          return `$${args.length}`;
        });
        return `(${cells.join(", ")})`;
      });
      let conflict = "";
      const on = params.get("on_conflict");
      if (on) {
        if (req.scope === "public") throw new RestError("Unauthorized.", 401);
        const targets = on.split(",").map((c) => need_column(cols, c.trim()));
        const merge = (req.prefer ?? "").includes("resolution=merge-duplicates");
        const set = keys.filter((k) => !on.split(",").includes(k)).map((k) => `${quote(k)} = excluded.${quote(k)}`);
        conflict = merge && set.length ? ` on conflict (${targets.join(", ")}) do update set ${set.join(", ")}` : ` on conflict (${targets.join(", ")}) do nothing`;
      }
      const sql = `with r as (insert into ${t} (${keys.map(quote).join(", ")}) values ${tuples.join(", ")}${conflict} returning *) select coalesce(json_agg(r), '[]'::json) as data from r`;
      const out = await run<{ data: unknown }>(sql, args);
      const wants = (req.prefer ?? "").includes("return=representation");
      return { status: 201, data: wants ? (out[0]?.data ?? []) : null };
    }

    if (req.method === "PATCH") {
      if (req.scope === "public") throw new RestError("Unauthorized.", 401);
      const body = req.body;
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new RestError("Invalid body.");
      const entries = Object.entries(body as Record<string, unknown>).filter(([, v]) => v !== undefined);
      if (!entries.length) throw new RestError("Invalid body.");
      const args: unknown[] = [];
      const sets = entries.map(([k, v]) => {
        const col = need_column(cols, k);
        args.push(clean_value(v));
        return `${col} = $${args.length}`;
      });
      const where = build_where(cols, params, args, "");
      if (!where) throw new RestError("A filter is required.");
      await run(`update ${t} set ${sets.join(", ")}${where}`, args);
      return { status: 204, data: null };
    }

    if (req.method === "DELETE") {
      if (req.scope === "public") throw new RestError("Unauthorized.", 401);
      const args: unknown[] = [];
      const where = build_where(cols, params, args, "");
      if (!where) throw new RestError("A filter is required.");
      await run(`delete from ${t}${where}`, args);
      return { status: 204, data: null };
    }
  } catch (e) {
    db_error(e);
  }
  throw new RestError("Method not allowed.", 405);
}

export async function handle_rpc(fn: string, args: unknown): Promise<RestResult> {
  if (fn !== "analytics_summary") throw new RestError("Not found.", 404);
  const raw = args && typeof args === "object" ? (args as { days?: unknown }).days : 30;
  const days = Number.isFinite(Number(raw)) ? Math.max(1, Math.min(365, Math.floor(Number(raw)))) : 30;
  try {
    const rows = await run<{ data: unknown }>(`select analytics_summary($1::int) as data`, [days]);
    return { status: 200, data: rows[0]?.data ?? null };
  } catch (e) {
    db_error(e);
  }
}
