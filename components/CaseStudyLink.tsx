"use client";
import Link from "next/link";
import { has_case_study } from "@/lib/content";
import type { Project } from "@/lib/types";
import { useCopy } from "@/lib/use_copy";

type Props = { project: Project; className: string };

export default function CaseStudyLink({ project, className }: Props) {
  const { buttons } = useCopy("shared");
  if (!has_case_study(project)) return null;
  return (
    <Link href={`/projects/${project.slug}`} className={className} aria-label={`${buttons.view_case_study}: ${project.title}`}>
      <span className="btn-label">{buttons.view_case_study}</span>
      <span className="btn-arrow" aria-hidden="true" />
    </Link>
  );
}
