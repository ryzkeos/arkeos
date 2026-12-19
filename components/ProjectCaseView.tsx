"use client";
import "@/styles/projects.css";
import "@/styles/case.css";
import type { CSSProperties } from "react";
import { useArkeosAnimations } from "@/hooks/useArkeosAnimations";
import { find_project, title_lines } from "@/lib/content";
import { safeUrl } from "@/lib/gsap";
import { useProjects, useTestimonials } from "@/lib/useContent";
import { useCopy } from "@/lib/use_copy";
import Btn from "./Btn";
import CtaSection from "./CtaSection";
import HeroLayout from "./hero/HeroLayout";
import ProjectMedia from "./ProjectMedia";
import SectionHeader from "./SectionHeader";
import TestimonialCard from "./TestimonialCard";

export default function ProjectCaseView({ slug }: { slug: string }) {
  const projects = useProjects();
  const testimonials = useTestimonials();
  const { case: cs } = useCopy("projects");
  const { buttons } = useCopy("shared");
  const project = projects ? find_project(projects, slug) : undefined;

  useArkeosAnimations({ pageHero: true, ready: projects !== null });

  if (!project) return <main className="pg-projects pg-case" aria-busy={projects === null} />;

  const link = safeUrl(project.url);
  const reviews = (testimonials ?? []).filter((t) => t.project && t.project.toLowerCase() === project.title.toLowerCase());
  const facts = [
    project.client ? { label: cs.client_label, value: project.client } : null,
    project.year ? { label: cs.year_label, value: project.year } : null,
  ].filter((f): f is { label: string; value: string } => f !== null);
  const hero = {
    eyebrow: cs.eyebrow,
    lines: title_lines(project.title),
    sub: project.description,
    ghost: cs.ghost,
    cta: null,
  };

  return (
    <main className="pg-projects pg-case" style={{ "--card-accent": project.color || "var(--color-accent)" } as CSSProperties}>
      <HeroLayout variant="page" ariaLabel={project.title} copy={hero} />

      <section className="cs-sec cs-overview" aria-label={project.title}>
        {project.media && (
          <div className="cs-media reveal" aria-hidden="true">
            <ProjectMedia src={project.media} />
          </div>
        )}
        {(facts.length > 0 || (project.tags ?? []).length > 0 || link) && (
          <dl className="cs-facts reveal">
            {facts.map((f) => (
              <div key={f.label} className="cs-fact">
                <dt className="section-lbl">{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
            {(project.tags ?? []).length > 0 && (
              <div className="cs-fact cs-fact--wide">
                <dt className="section-lbl">{cs.stack_label}</dt>
                <dd className="cs-tags">{project.tags.map((t) => <span key={t} className="tag">{t}</span>)}</dd>
              </div>
            )}
            {link && (
              <div className="cs-fact cs-fact--action">
                <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn--visible" aria-label={`${cs.visit_label}: ${project.title}`}>
                  <span className="btn-label">{cs.visit_label}</span>
                  <span className="btn-arrow" aria-hidden="true" />
                </a>
              </div>
            )}
          </dl>
        )}
      </section>

      {project.challenge && (
        <section className="cs-sec" aria-label={cs.challenge.label}>
          <SectionHeader copy={cs.challenge} />
          <p className="cs-text reveal">{project.challenge}</p>
        </section>
      )}

      {project.solution && (
        <section className="cs-sec" aria-label={cs.solution.label}>
          <SectionHeader copy={cs.solution} />
          <p className="cs-text reveal">{project.solution}</p>
        </section>
      )}

      {(project.results ?? []).length > 0 && (
        <section className="cs-sec" aria-label={cs.results.label}>
          <SectionHeader copy={cs.results} />
          <ul className="cs-results">
            {project.results!.map((r) => <li key={r} className="cs-result reveal">{r}</li>)}
          </ul>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="cs-sec" aria-label={cs.review.label}>
          <SectionHeader copy={cs.review} />
          <div className="tm-grid" role="list">
            {reviews.map((t) => <TestimonialCard key={t.id} item={t} />)}
          </div>
        </section>
      )}

      <section className="cs-sec cs-back" aria-label={cs.back_label}>
        <Btn href="/projects" label={cs.back_label} ariaLabel={`${buttons.view_all_projects}`} className="btn--visible" />
      </section>

      <CtaSection />
    </main>
  );
}
