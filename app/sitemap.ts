import type { MetadataRoute } from "next";
import { has_case_study } from "@/lib/content";
import { load_projects } from "@/lib/server_content";
import { abs_url } from "@/lib/site";

const ROUTES = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/services", priority: 0.9, changeFrequency: "monthly" },
  { path: "/projects", priority: 0.8, changeFrequency: "weekly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.7, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const projects = (await load_projects()).filter(has_case_study);
  return [
    ...ROUTES.map(({ path, priority, changeFrequency }) => ({ url: abs_url(path), lastModified: now, changeFrequency, priority })),
    ...projects.map((p) => ({ url: abs_url(`/projects/${p.slug}`), lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
