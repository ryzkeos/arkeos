"use client";
import "@/styles/faq.css";
import { useId, useState } from "react";
import type { SectionCopy } from "@/defaults";
import SectionHeader from "./SectionHeader";

type Props = { copy: SectionCopy; items: { question: string; answer: string }[] };

export default function FaqSection({ copy, items }: Props) {
  const base = useId();
  const [open, set_open] = useState<number | null>(null);
  if (items.length === 0) return null;

  return (
    <section id="faq" aria-label={copy.label}>
      <SectionHeader copy={copy} />
      <div className="faq-list">
        {items.map((item, i) => {
          const is_open = open === i;
          const id = `${base}-${i}`;
          return (
            <div key={id} className={`faq-item reveal${is_open ? " is-open" : ""}`}>
              <h3 className="faq-q">
                <button type="button" id={`${id}-q`} aria-expanded={is_open} aria-controls={`${id}-a`} onClick={() => set_open(is_open ? null : i)}>
                  <span className="faq-q__text">{item.question}</span>
                  <span className="faq-q__icon" aria-hidden="true" />
                </button>
              </h3>
              <div className="faq-a" id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} aria-hidden={!is_open}>
                <div className="faq-a__inner"><p>{item.answer}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
