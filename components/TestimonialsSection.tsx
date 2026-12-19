"use client";
import type { SectionCopy } from "@/defaults";
import { testimonial_summary } from "@/lib/content";
import type { Testimonial } from "@/lib/types";
import SectionHeader from "./SectionHeader";
import Stars from "./Stars";
import TestimonialCard from "./TestimonialCard";

type Props = { items: Testimonial[]; copy: SectionCopy };

export default function TestimonialsSection({ items, copy }: Props) {
  if (items.length === 0) return null;
  const { count, average } = testimonial_summary(items);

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
        {items.map((t) => <TestimonialCard key={t.id} item={t} />)}
      </div>
    </section>
  );
}
