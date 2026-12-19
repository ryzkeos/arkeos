import { DEFAULTS } from "@/defaults";
import { dbGet } from "@/lib/db";
import { getCopy, legacy_stats } from "./copy";
import type {
  ProcessStep,
  Project,
  Service,
  SiteSettings,
  StatItem,
  TeamMember,
  Testimonial,
  ValueItem,
} from "./types";

const DEFAULT_HEADLINE = ["WE BUILD", "DIGITAL", "LEGACIES."];

type Raw = Record<string, unknown>;

const isObj = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strOrNull = (v: unknown): string | null => str(v) || null;

function strList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(str).filter(Boolean);
}

function bySortOrder<T extends { sort_order?: number }>(items: T[]): T[] {
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => (a.item.sort_order ?? 0) - (b.item.sort_order ?? 0) || a.i - b.i)
    .map((e) => e.item);
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function valid_slug(v: unknown): string | null {
  return typeof v === "string" && v.length <= 80 && SLUG_PATTERN.test(v) ? v : null;
}

export const has_case_study = (p: Project): boolean =>
  !!p.slug && !!(p.challenge || p.solution || (p.results && p.results.length > 0));

export const find_project = (list: Project[], slug: string): Project | undefined =>
  list.find((p) => p.slug === slug && has_case_study(p));

export function title_lines(title: string, max = 3): string[] {
  const words = title.toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  const size = Math.ceil(words.length / Math.min(max, words.length));
  const out: string[] = [];
  for (let i = 0; i < words.length; i += size) out.push(words.slice(i, i + size).join(" "));
  return out;
}

function toProject(v: unknown): Project | null {
  if (!isObj(v)) return null;
  const title = str(v.title);
  if (!title) return null;
  return {
    id: typeof v.id === "string" || typeof v.id === "number" ? String(v.id) : undefined,
    title,
    description: str(v.description),
    tags: strList(v.tags),
    media: strOrNull(v.media),
    color: strOrNull(v.color),
    url: strOrNull(v.url),
    visible: v.visible !== false,
    featured: v.featured === true,
    sort_order: typeof v.sort_order === "number" ? v.sort_order : undefined,
    slug: valid_slug(v.slug),
    client: strOrNull(v.client),
    year: strOrNull(v.year),
    challenge: strOrNull(v.challenge),
    solution: strOrNull(v.solution),
    results: typeof v.results === "string" ? v.results.split("\n").map((l) => l.trim()).filter(Boolean) : strList(v.results),
  };
}

function toService(v: unknown): Service | null {
  if (!isObj(v)) return null;
  const title = str(v.title);
  if (!title) return null;
  return {
    id: typeof v.id === "string" || typeof v.id === "number" ? String(v.id) : title,
    title,
    description: str(v.description),
    tags: strList(v.tags),
    price: strOrNull(v.price),
    icon_url: strOrNull(v.icon_url),
    cinema_url: strOrNull(v.cinema_url),
    visible: v.visible !== false,
    sort_order: typeof v.sort_order === "number" ? v.sort_order : undefined,
  };
}

function toTestimonial(v: unknown): Testimonial | null {
  if (!isObj(v)) return null;
  const name = str(v.name);
  const quote = str(v.quote);
  if (!name || !quote) return null;
  const rating = typeof v.rating === "number" ? Math.round(v.rating) : 5;
  const status = v.status === "pending" || v.status === "hidden" ? v.status : "approved";
  return {
    id: typeof v.id === "string" || typeof v.id === "number" ? String(v.id) : name,
    name,
    role: str(v.role),
    company: str(v.company),
    quote,
    rating: Math.min(5, Math.max(1, rating)),
    project: strOrNull(v.project),
    status,
    featured: v.featured === true,
    sort_order: typeof v.sort_order === "number" ? v.sort_order : undefined,
    created_at: strOrNull(v.created_at),
  };
}

function collect<T>(rows: unknown, convert: (v: unknown) => T | null): T[] {
  if (!Array.isArray(rows)) return [];
  const out: T[] = [];
  for (const row of rows) {
    const item = convert(row);
    if (item) out.push(item);
  }
  return out;
}

export const fallback_projects = (): Project[] =>
  bySortOrder(collect(DEFAULTS.projects.projects, toProject).filter((p) => p.visible));

export const fallback_services = (): Service[] =>
  bySortOrder(collect(DEFAULTS.services.services, toService).filter((s) => s.visible));

export function parse_projects(raw: unknown): Project[] | null {
  return Array.isArray(raw) ? collect(raw, toProject).filter((p) => p.visible) : null;
}

export function parse_services(raw: unknown): Service[] | null {
  return Array.isArray(raw) ? collect(raw, toService).filter((s) => s.visible) : null;
}

export function parse_testimonials(raw: unknown): Testimonial[] | null {
  return Array.isArray(raw) ? collect(raw, toTestimonial).filter((t) => t.status === "approved") : null;
}

export const fallback_testimonials = (): Testimonial[] => [];

export function testimonial_summary(items: Testimonial[]): { count: number; average: number } {
  if (items.length === 0) return { count: 0, average: 0 };
  const total = items.reduce((sum, t) => sum + t.rating, 0);
  return { count: items.length, average: Math.round((total / items.length) * 10) / 10 };
}

export function parse_settings(raw: unknown): SiteSettings | null {
  if (!isObj(raw)) return null;
  const out: Record<string, string> = {};
  for (const k of Object.keys(raw)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    const v = raw[k];
    if (typeof v === "string") out[k] = v;
  }
  return out as SiteSettings;
}

export async function fetch_projects(): Promise<Project[]> {
  const rows = await dbGet<unknown>("projects", "select=*&visible=eq.true&order=sort_order.asc");
  const items = parse_projects(rows) ?? [];
  return items.length > 0 ? items : fallback_projects();
}

export async function fetch_services(): Promise<Service[]> {
  const rows = await dbGet<unknown>("services", "select=*&visible=eq.true&order=sort_order.asc");
  const items = parse_services(rows) ?? [];
  return items.length > 0 ? items : fallback_services();
}

export async function fetch_testimonials(): Promise<Testimonial[]> {
  const rows = await dbGet<unknown>("testimonials", "select=*&status=eq.approved&order=featured.desc,sort_order.asc,created_at.desc");
  return parse_testimonials(rows) ?? [];
}

export async function loadProjects(): Promise<Project[]> {
  try {
    return await fetch_projects();
  } catch {
    return fallback_projects();
  }
}

export async function loadServices(): Promise<Service[]> {
  try {
    return await fetch_services();
  } catch {
    return fallback_services();
  }
}

export function getIdentity(s: SiteSettings) {
  const shared = getCopy("shared", s);
  const home = getCopy("home", s);
  const name = shared.brand.name;
  return {
    name,
    tagline: shared.brand.tagline,
    email: shared.brand.email,
    responseTime: shared.brand.response_time,
    foundedYear: shared.brand.founded_year,
    heroHeadline: home.hero.lines.length ? home.hero.lines.slice(0, 3) : DEFAULT_HEADLINE,
    heroDeco: shared.hero.deco || name.toUpperCase().slice(0, 12),
  };
}

export function getTeam(s: SiteSettings): TeamMember[] {
  return getCopy("about", s).team_members;
}

export function getStats(s: SiteSettings): StatItem[] {
  return getCopy("about", s).stats_items;
}

export function getValues(s: SiteSettings): ValueItem[] {
  return getCopy("about", s).values_items;
}

export function getProcess(s: SiteSettings): ProcessStep[] {
  return getCopy("services", s).process_steps;
}

export function getStory(s: SiteSettings): string[] {
  return getCopy("about", s).story_paragraphs;
}

const DEFAULT_WHAT_INTRO =
  "We are not a production house. We are your unfair advantage. Every project we touch becomes a benchmark in its category, not by accident, by obsession.";
const DEFAULT_WORK_INTRO = "A selection of recent projects from the studio.";

export function getSectionCopy(s: SiteSettings) {
  const home = getCopy("home", s);
  return {
    what: home.what.intro || DEFAULT_WHAT_INTRO,
    work: home.work.intro || DEFAULT_WORK_INTRO,
  };
}
