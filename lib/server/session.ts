import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "arkeos_admin";
export const SESSION_HOURS = 12;

const b64 = (buf: Buffer) => buf.toString("base64url");

function secret(): string {
  const value = process.env.SESSION_SECRET ?? "";
  if (value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return value;
}

function sign(payload: string): string {
  return b64(createHmac("sha256", secret()).update(payload).digest());
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function make_token(): string {
  const payload = b64(Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_HOURS * 3600 * 1000 })));
  return `${payload}.${sign(payload)}`;
}

export function check_token(token: string | undefined): boolean {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  try {
    if (!same(sig, sign(payload))) return false;
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof exp === "number" && exp > Date.now();
  } catch {
    return false;
  }
}

export function read_cookie(req: Request, name: string): string | undefined {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

export function is_admin(req: Request): boolean {
  try {
    return check_token(read_cookie(req, COOKIE_NAME));
  } catch {
    return false;
  }
}

export function same_origin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function cookie_header(token: string, hours: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(hours * 3600)}${secure}`;
}

export function hash_password(password: string, salt_hex: string): string {
  return scryptSync(password, Buffer.from(salt_hex, "hex"), 64).toString("hex");
}

export function check_login(email: string, password: string): boolean {
  const want_email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const [kind, salt, hash] = (process.env.ADMIN_PASSWORD_HASH ?? "").split(":");
  const ready = !!want_email && kind === "scrypt" && !!salt && !!hash;
  const got = ready ? hash_password(password, salt) : hash_password(password, "00".repeat(16));
  const hash_ok = ready && same(got, hash);
  const email_ok = same(email.trim().toLowerCase(), want_email || "-");
  return hash_ok && email_ok;
}
