"use client";
import "@/styles/contact.css";
import "@/styles/feedback.css";
import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { dbSubmitFeedback } from "@/lib/db";
import { useCopy } from "@/lib/use_copy";
import { useSiteSettingsLoaded } from "./SiteSettings";
import { useArkeosAnimations } from "@/hooks/useArkeosAnimations";
import HeroLayout from "./hero/HeroLayout";
import Btn from "./Btn";

type Form = { name: string; role: string; company: string; project: string; quote: string };
const EMPTY: Form = { name: "", role: "", company: "", project: "", quote: "" };
const STAR = "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z";

export default function FeedbackView() {
  const copy = useCopy("feedback");
  const loaded = useSiteSettingsLoaded();
  useArkeosAnimations({ ready: loaded });

  const [form, setForm] = useState<Form>(EMPTY);
  const [rating, setRating] = useState(0);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [phase, setPhase] = useState<"form" | "leaving" | "done">("form");
  const formWrap = useRef<HTMLDivElement>(null);
  const success = useRef<HTMLDivElement>(null);
  const errBox = useRef<HTMLDivElement>(null);

  const { hero, info, form: f, success: ok, errors } = copy;

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }));

  useEffect(() => {
    if (error && errBox.current && !prefersReducedMotion())
      gsap.from(errBox.current, { opacity: 0, y: 8, duration: 0.4, ease: "power2.out" });
  }, [error]);

  useEffect(() => {
    if (phase === "leaving") {
      if (prefersReducedMotion() || !formWrap.current) return setPhase("done");
      gsap.to(formWrap.current, { opacity: 0, y: -14, duration: 0.45, ease: "power2.inOut", onComplete: () => setPhase("done") });
    }
    if (phase === "done" && success.current) {
      if (prefersReducedMotion()) gsap.set(success.current, { opacity: 1, y: 0 });
      else gsap.to(success.current, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" });
    }
  }, [phase]);

  const submit = async () => {
    if (sending) return;
    setError(null);
    const v = { name: form.name.trim(), role: form.role.trim(), company: form.company.trim(), project: form.project.trim(), quote: form.quote.trim() };
    if (!v.name || !v.quote) return setError(errors.required);
    if (rating < 1) return setError(errors.rating);
    setSending(true);
    try {
      await dbSubmitFeedback({ ...v, rating, website });
      setPhase("leaving");
    } catch (err) {
      setError(err instanceof TypeError ? errors.network : errors.server);
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="pg-contact pg-feedback">
      <HeroLayout variant="page" ariaLabel={hero.lines.join(" ")} copy={hero} />

      <section id="feedback" aria-label={info.title} aria-busy={!loaded}>
        {!loaded ? (
          <div className="contact-layout contact-skeleton" aria-hidden="true">
            <div className="contact-skeleton__info">
              <span className="sk sk--title" />
              <span className="sk sk--line" />
              <span className="sk sk--line" />
            </div>
            <div className="contact-skeleton__form">
              {[0, 1, 2, 3].map((i) => <span key={i} className="sk sk--field" />)}
              <span className="sk sk--area" />
            </div>
          </div>
        ) : (
          <div className="contact-layout">
            <div className="contact-info reveal">
              <h2 className="contact-info__title">{info.title}</h2>
              <p className="contact-info__body">{info.body}</p>
            </div>

            <div className="contact-form-wrap reveal">
              {phase !== "done" && (
                <div ref={formWrap}>
                  <form className="contact-form" aria-label={hero.eyebrow || info.title} noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
                    <div className="form-row">
                      <div className="form-field">
                        <label htmlFor="fb-name">{f.name_label}</label>
                        <div className="input-wrap"><input type="text" id="fb-name" name="name" placeholder={f.name_placeholder} autoComplete="name" required aria-required="true" maxLength={100} value={form.name} onChange={set("name")} /></div>
                      </div>
                      <div className="form-field">
                        <label htmlFor="fb-project">{f.project_label}</label>
                        <div className="input-wrap"><input type="text" id="fb-project" name="project" placeholder={f.project_placeholder} maxLength={100} value={form.project} onChange={set("project")} /></div>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-field">
                        <label htmlFor="fb-role">{f.role_label}</label>
                        <div className="input-wrap"><input type="text" id="fb-role" name="role" placeholder={f.role_placeholder} autoComplete="organization-title" maxLength={100} value={form.role} onChange={set("role")} /></div>
                      </div>
                      <div className="form-field">
                        <label htmlFor="fb-company">{f.company_label}</label>
                        <div className="input-wrap"><input type="text" id="fb-company" name="company" placeholder={f.company_placeholder} autoComplete="organization" maxLength={100} value={form.company} onChange={set("company")} /></div>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-field form-full">
                        <span className="fb-label" id="fb-rating-label">{f.rating_label}</span>
                        <div className="fb-rating" role="radiogroup" aria-labelledby="fb-rating-label">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              role="radio"
                              aria-checked={rating === n}
                              aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                              className={`fb-star${n <= rating ? " is-on" : ""}`}
                              onClick={() => setRating(n)}
                            >
                              <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false"><path d={STAR} /></svg>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-field form-full">
                        <label htmlFor="fb-quote">{f.review_label}</label>
                        <div className="input-wrap"><textarea id="fb-quote" name="quote" required aria-required="true" maxLength={1000} value={form.quote} onChange={set("quote")} placeholder={f.review_placeholder} /></div>
                      </div>
                    </div>

                    <div className="hp-field" aria-hidden="true">
                      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                    </div>

                    <div className="form-error" ref={errBox} role="alert" aria-live="polite" style={{ display: error ? "block" : "none" }}>
                      <p>{error}</p>
                    </div>

                    <div className="form-submit">
                      {f.note && <p className="form-note">{f.note}</p>}
                      <button type="submit" className="btn btn-submit" aria-disabled={sending || undefined} aria-busy={sending || undefined}>
                        <span className="btn-label">{sending ? f.sending_label : f.submit_label}</span>
                        <span className="btn-arrow" aria-hidden="true" />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="form-success" ref={success} role="status" aria-live="polite" aria-label={ok.title} style={{ display: phase === "done" ? "flex" : "none" }}>
                <div className="form-success__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg></div>
                <h2 className="form-success__title">{ok.title}</h2>
                <p className="form-success__body">{ok.body}</p>
                {ok.back_label && <Btn href="/" label={ok.back_label} className="btn--visible" />}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
