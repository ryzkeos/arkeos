"use client";
import "@/styles/testimonials.css";
import type { SectionCopy } from "@/defaults";
import { testimonial_summary } from "@/lib/content";
import type { Testimonial } from "@/lib/types";
import SectionHeader from "./SectionHeader";
import Stars from "./Stars";

type Props = { items: Testimonial[]; copy: SectionCopy };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

export default function TestimonialsSection({ items, copy }: Props) {
  if (items.length === 0) return null;
  const { count, average } = testimonial_summary(items);
  const who = (t: Testimonial) => [t.role, t.company].filter(Boolean).join(", ");

  return (
    <section id="testimonials" className="section" aria-label={copy.label}>
      <SectionHeader copy={copy} />
      <div className="tm-summary reveal">
        <span className="tm-summary__score" aria-hidden="true">{average.toFixed(1)}</span>
        <div className="tm-summary__meta">
          <Stars value={average} size={18} label={`Average rating ${average.toFixed(1)} out of 5`} />
          <span className="tm-summary__count">{count === 1 ? "1 Client Review" : `${count} Client Reviews`}</span>
        </div>
      </div>
      <div className="tm-grid" role="list">
        {items.map((t) => (
          <figure key={t.id} className="tm-card reveal" role="listitem">
            <Stars value={t.rating} />
            <blockquote className="tm-card__quote">{t.quote}</blockquote>
            <figcaption className="tm-card__who">
              <span className="tm-card__avatar" aria-hidden="true">{initials(t.name)}</span>
              <span className="tm-card__id">
                <strong className="tm-card__name">{t.name}</strong>
                {who(t) && <span className="tm-card__role">{who(t)}</span>}
                {t.project && <span className="tm-card__project">{t.project}</span>}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
