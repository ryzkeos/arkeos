import { notFound } from "next/navigation";
import ProjectCaseView from "@/components/ProjectCaseView";
import { find_project } from "@/lib/content";
import { load_projects } from "@/lib/server_content";
import { page_meta } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const project = find_project(await load_projects(), slug);
  if (!project) return {};
  return page_meta({
    path: `/projects/${slug}`,
    page: `${project.title} Case Study`,
    description: project.description || `Case study of ${project.title} by Arkeos.`,
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const project = find_project(await load_projects(), slug);
  if (!project) notFound();
  return <ProjectCaseView slug={slug} />;
}
