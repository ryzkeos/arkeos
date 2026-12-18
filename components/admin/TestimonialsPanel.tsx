"use client";
import { useCallback, useEffect, useState } from "react";
import * as db from "@/lib/db";
import type { Testimonial, TestimonialStatus } from "@/lib/types";
import { IconBtn, PanelHead, msg, type PanelProps } from "./shared";

type Form = { name: string; role: string; company: string; quote: string; rating: number; project: string; status: TestimonialStatus; featured: boolean };

const BLANK: Form = { name: "", role: "", company: "", quote: "", rating: 5, project: "", status: "approved", featured: false };
const FILTERS = ["all", "pending", "approved", "hidden"] as const;

type Filter = (typeof FILTERS)[number];

function RatingPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="form-group">
      <span className="admin-field-label" id="tf-rating-label">Rating</span>
      <div className="rating-pick" role="radiogroup" aria-labelledby="tf-rating-label">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
            className={`rating-pick__star${n <= value ? " is-on" : ""}`}
            onClick={() => onChange(n)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
              <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function TestimonialsPanel({ toast, ask, onPending }: PanelProps & { onPending?: (n: number) => void }) {
  const [list, setList] = useState<Testimonial[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const [f, setF] = useState<Form>(BLANK);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    db.dbGetTestimonials()
      .then((d) => {
        const rows = Array.isArray(d) ? d : [];
        setList(rows);
        setError("");
        onPending?.(rows.filter((t) => t.status === "pending").length);
      })
      .catch(() => setError("Failed to load testimonials. Run db/schema.sql if this is the first time."));
  }, [onPending]);
  useEffect(load, [load]);

  const open = (t: Testimonial | null) => {
    setEditing(t?.id ?? null);
    setF(
      t
        ? { name: t.name, role: t.role, company: t.company, quote: t.quote, rating: t.rating, project: t.project ?? "", status: t.status, featured: t.featured }
        : BLANK
    );
  };

  const save = async () => {
    if (saving) return;
    const name = f.name.trim();
    const quote = f.quote.trim();
    if (!name) return toast("Name is required.", true);
    if (!quote) return toast("The review text is required.", true);
    if (quote.length > 1000) return toast("The review is too long. Keep it under 1000 characters.", true);
    const payload: Partial<Testimonial> = {
      name,
      role: f.role.trim(),
      company: f.company.trim(),
      quote,
      rating: f.rating,
      project: f.project.trim() || null,
      status: f.status,
      featured: f.featured,
    };
    if (!editing) payload.sort_order = list?.length ?? 0;
    setSaving(true);
    try {
      await db.dbSaveTestimonial(editing ?? null, payload);
      setEditing(undefined);
      load();
      toast("Testimonial saved.");
    } catch (e) {
      toast(msg(e, "Failed to save testimonial."), true);
    } finally {
      setSaving(false);
    }
  };

  const set_status = (t: Testimonial, status: TestimonialStatus) =>
    db.dbSaveTestimonial(t.id, { status }).then(load).catch(() => toast("Failed to update.", true));

  const toggle_featured = (t: Testimonial) =>
    db.dbSaveTestimonial(t.id, { featured: !t.featured }).then(load).catch(() => toast("Failed to update.", true));

  const del = (id: string) =>
    ask("Delete this testimonial? This cannot be undone.", () =>
      db.dbDeleteTestimonial(id).then(() => { load(); toast("Testimonial deleted."); }).catch(() => toast("Failed to delete.", true)));

  const copy_link = async () => {
    const link = `${window.location.origin}/feedback`;
    try {
      await navigator.clipboard.writeText(link);
      toast("Feedback link copied.");
    } catch {
      toast(`Copy this link: ${link}`);
    }
  };

  const shown = list === null ? null : filter === "all" ? list : list.filter((t) => t.status === filter);
  const rated = list ? list.filter((t) => t.status === "approved") : [];
  const average = rated.length ? (rated.reduce((s, t) => s + t.rating, 0) / rated.length).toFixed(1) : "0.0";

  return (
    <div className="admin-panel" id="panel-testimonials" style={{ display: "block" }}>
      <PanelHead title="TESTIMONIALS" sub={`Client reviews shown on the Home page. Approved: ${rated.length}. Average rating: ${average}.`} error={error} />
      <div className="admin-actions" style={{ marginBottom: "1.2rem" }}>
        <button className="admin-btn admin-btn--accent" onClick={() => open(null)} aria-label="Add a new testimonial">+ Add Testimonial</button>
        <button className="admin-btn" onClick={copy_link} aria-label="Copy the client feedback form link">Copy Feedback Link</button>
      </div>

      {editing !== undefined && (
        <div className="admin-form" id="testimonial-form" aria-label="Testimonial editor" style={{ display: "block" }}>
          <p className="form-title">{editing ? "EDIT TESTIMONIAL" : "ADD TESTIMONIAL"}</p>
          <div className="admin-form-grid">
            <div className="form-group">
              <label htmlFor="tf-name">Client Name</label>
              <input type="text" id="tf-name" maxLength={100} aria-required="true" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="tf-role">Role (optional)</label>
              <input type="text" id="tf-role" maxLength={100} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="tf-company">Company (optional)</label>
              <input type="text" id="tf-company" maxLength={100} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="tf-project">Project (optional)</label>
              <input type="text" id="tf-project" maxLength={100} value={f.project} onChange={(e) => setF({ ...f, project: e.target.value })} />
            </div>
            <div className="form-group admin-form-full">
              <label htmlFor="tf-quote">Review</label>
              <textarea id="tf-quote" maxLength={1000} aria-required="true" value={f.quote} onChange={(e) => setF({ ...f, quote: e.target.value })} />
            </div>
            <RatingPicker value={f.rating} onChange={(rating) => setF((x) => ({ ...x, rating }))} />
            <div className="form-group">
              <span className="admin-field-label" id="tf-status-label">Status</span>
              <div className="admin-filters" role="radiogroup" aria-labelledby="tf-status-label">
                {(["pending", "approved", "hidden"] as const).map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={f.status === s} className={`filter-btn${f.status === s ? " active" : ""}`} onClick={() => setF((x) => ({ ...x, status: s }))}>
                    {s[0].toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="admin-actions admin-actions--end">
            <button className="admin-btn" onClick={() => setEditing(undefined)} disabled={saving} aria-label="Cancel editing">Cancel</button>
            <button className="admin-btn admin-btn--accent" onClick={save} disabled={saving} aria-busy={saving} aria-label="Save testimonial">{saving ? "Saving…" : "Save Testimonial"}</button>
          </div>
        </div>
      )}

      <div className="admin-filters" role="group" aria-label="Filter testimonials">
        {FILTERS.map((x) => (
          <button key={x} className={`filter-btn${filter === x ? " active" : ""}`} onClick={() => setFilter(x)} aria-label={`Show ${x} testimonials`}>
            {x[0].toUpperCase() + x.slice(1)}
          </button>
        ))}
      </div>

      <div className="list-wrap" aria-label="Testimonials list" role="list">
        {shown === null ? <p className="admin-empty">Loading…</p> : shown.length === 0 ? (
          <p className="admin-empty">No testimonials here yet.</p>
        ) : shown.map((t) => (
          <div key={t.id} className="project-row" role="listitem" aria-label={`Testimonial from ${t.name}`}>
            <div className="project-row__info">
              <strong>{t.name} <span className={`status-badge status-${t.status}`}>{t.status}</span></strong>
              <span className="project-row__tags">{"★".repeat(t.rating)}{"☆".repeat(5 - t.rating)} {t.quote.slice(0, 70)}{t.quote.length > 70 ? "…" : ""}</span>
            </div>
            <div className="admin-actions">
              {t.status === "pending" && <IconBtn icon="check" label={`Approve ${t.name}`} onClick={() => set_status(t, "approved")} />}
              <IconBtn icon="star" label={t.featured ? `Unfeature ${t.name}` : `Feature ${t.name}`} active={t.featured} onClick={() => toggle_featured(t)} />
              <IconBtn icon="edit" label={`Edit ${t.name}`} onClick={() => open(t)} />
              {t.status !== "pending" && (
                <IconBtn icon={t.status === "approved" ? "eye_off" : "eye"} label={t.status === "approved" ? `Hide ${t.name}` : `Show ${t.name}`} onClick={() => set_status(t, t.status === "approved" ? "hidden" : "approved")} />
              )}
              <IconBtn icon="trash" label={`Delete ${t.name}`} danger onClick={() => del(t.id)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
