import { neon } from "@neondatabase/serverless";

type Runner = { query: (text: string, params?: unknown[]) => Promise<unknown> };

let runner: Runner | null = null;

function get_runner(): Runner {
  if (runner) return runner;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  runner = neon(url) as unknown as Runner;
  return runner;
}

export async function run<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const rows = await get_runner().query(text, params);
  return Array.isArray(rows) ? (rows as T[]) : [];
}
