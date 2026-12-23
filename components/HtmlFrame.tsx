"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import MediaLoader from "./MediaLoader";

const DESIGN_W = 1280;
const DESIGN_H = 720;

export default function HtmlFrame({ src }: { src: string }) {
  const [doc, set_doc] = useState<string | null | false>(null);
  const [visible, set_visible] = useState(false);
  const [ready, set_ready] = useState(false);
  const [scale, set_scale] = useState<number | null>(null);
  const mark = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = mark.current?.parentElement;
    if (!el) return;
    const fit = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) set_scale(Math.max(width / DESIGN_W, height / DESIGN_H));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit_style: CSSProperties = {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: DESIGN_W,
    height: DESIGN_H,
    maxWidth: "none",
    transformOrigin: "center center",
    transform: `translate(-50%, -50%) scale(${scale ?? 1})`,
    border: 0,
    background: "transparent",
  };

  useEffect(() => {
    const el = mark.current?.parentElement;
    if (!el) return;
    let in_view = false;
    const sync = () => set_visible(in_view && !document.hidden);
    const io = new IntersectionObserver(([e]) => { in_view = e.isIntersecting; sync(); }, { threshold: 0.01 });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    if (!visible || doc !== null) return;
    let live = true;
    const ctrl = new AbortController();
    fetch(src, { signal: ctrl.signal })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error("html unreadable"))))
      .then((text) => { if (live) set_doc(text); })
      .catch(() => { if (live) set_doc(false); });
    return () => {
      live = false;
      ctrl.abort();
    };
  }, [src, visible, doc]);

  useEffect(() => { set_doc(null); set_ready(false); }, [src]);
  useEffect(() => { if (!visible) set_ready(false); }, [visible]);
  useEffect(() => {
    if (!visible || ready) return;
    const timer = window.setTimeout(() => set_ready(true), 12000);
    return () => window.clearTimeout(timer);
  }, [visible, ready, src]);

  return (
    <>
      <span ref={mark} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", visibility: "hidden" }} />
      {visible && scale !== null && doc === false && <iframe style={fit_style} src={src} title="" tabIndex={-1} sandbox="allow-scripts" aria-hidden="true" onLoad={() => set_ready(true)} />}
      {visible && scale !== null && typeof doc === "string" && <iframe style={fit_style} srcDoc={doc} title="" tabIndex={-1} sandbox="allow-scripts" aria-hidden="true" onLoad={() => set_ready(true)} />}
      {visible && !ready && <MediaLoader />}
    </>
  );
}
