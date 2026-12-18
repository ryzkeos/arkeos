"use client";
import "@/styles/home.css";
import { type HeroCopy, type SectionCopy } from "@/defaults";
import { fill_vars } from "@/lib/copy";
import { useProjects, useServices, useTestimonials } from "@/lib/useContent";
import { useCopy, useCopyVars } from "@/lib/use_copy";
import { useArkeosAnimations } from "@/hooks/useArkeosAnimations";
import { use_stats } from "@/hooks/use_stats";
import { useIntroDone } from "@/lib/preloader";
import { useSiteSettingsLoaded } from "./SiteSettings";
import HeroLayout from "./hero/HeroLayout";
import ServiceCard from "./ServiceCard";
import CtaSection from "./CtaSection";
import ProjectGrid from "./ProjectGrid";
import SectionHeader from "./SectionHeader";
import TestimonialsSection from "./TestimonialsSection";

const MAX_CARDS = 24;
const HOME_PROJECTS_MAX = 5;
const clamp_count = (n: number) => Math.min(MAX_CARDS, Math.max(0, Math.floor(n)));

const ICONS = [
  <><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></>,
  <polygon points="5 3 19 12 5 21 5 3" />,
  <><rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></>,
  <><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></>,
];

export default function HomeView() {
  const settingsLoaded = useSiteSettingsLoaded();
  const allProjects = useProjects();
  const allServices = useServices();
  const allTestimonials = useTestimonials();
  const introDone = useIntroDone();
  const copy = useCopy("home");
  const { brand } = useCopy("shared");
  const vars = useCopyVars();

  const work_n = Math.min(HOME_PROJECTS_MAX, clamp_count(copy.work_count));
  const projects = allProjects
    ? [...allProjects.filter((p) => p.featured), ...allProjects.filter((p) => !p.featured)].slice(0, work_n)
    : [];
  const services = allServices ? allServices.slice(0, clamp_count(copy.what_count)) : [];
  const contentReady = settingsLoaded && allProjects !== null && allServices !== null && allTestimonials !== null;

  useArkeosAnimations({ ready: introDone && contentReady });

  const text = (v: string) => fill_vars(v, vars);
  const section = (c: SectionCopy): SectionCopy => ({ ...c, label: text(c.label) });

  const hero_copy: HeroCopy = {
    ...copy.hero,
    eyebrow: text(copy.hero.eyebrow),
    sub: copy.hero.sub || brand.tagline,
    ghost: copy.hero.ghost || brand.name,
  };

  const stats = use_stats();
  const why = section(copy.why);

  return (
    <main className="pg-home">
      <HeroLayout copy={hero_copy} ariaLabel={brand.name} variant="full" />

      {projects.length > 0 && (
        <section id="projects" className="section" aria-label={copy.work.label}>
          <SectionHeader cta_id="btn-all" copy={section(copy.work)} />
          <ProjectGrid projects={projects} variant="home" />
        </section>
      )}

      {services.length > 0 && (
        <section id="what" className="section" aria-label={copy.what.label}>
          <SectionHeader cta_id="btn-svc" copy={section(copy.what)} />
          <div className="svc-cards" role="list">
            {services.map((s, i) => <ServiceCard key={s.id} service={s} icon={ICONS[i % ICONS.length]} index={i} />)}
          </div>
        </section>
      )}

      {contentReady && allTestimonials && <TestimonialsSection items={allTestimonials} copy={section(copy.testimonials)} />}

      {contentReady && stats.length > 0 && (
        <section id="why" className="section" aria-label={why.label}>
          <SectionHeader copy={why} />
          <div className="why-grid" role="list">
            {stats.map((w) => (
              <div key={w.label} className="why-item reveal" role="listitem">
                <div className="why-num" data-counter={w.n} aria-label={String(w.n)}>0</div>
                <h3 className="why-label">{w.label}</h3>
                {w.desc && <p className="why-desc">{w.desc}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      <CtaSection />
    </main>
  );
}
