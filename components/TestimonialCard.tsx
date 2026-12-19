import "@/styles/testimonials.css";
import type { Testimonial } from "@/lib/types";
import Stars from "./Stars";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

export default function TestimonialCard({ item }: { item: Testimonial }) {
  const who = [item.role, item.company].filter(Boolean).join(", ");
  return (
    <figure className="tm-card reveal" role="listitem">
      <Stars value={item.rating} />
      <blockquote className="tm-card__quote">{item.quote}</blockquote>
      <figcaption className="tm-card__who">
        <span className="tm-card__avatar" aria-hidden="true">{initials(item.name)}</span>
        <span className="tm-card__id">
          <strong className="tm-card__name">{item.name}</strong>
          {who && <span className="tm-card__role">{who}</span>}
          {item.project && <span className="tm-card__project">{item.project}</span>}
        </span>
      </figcaption>
    </figure>
  );
}
