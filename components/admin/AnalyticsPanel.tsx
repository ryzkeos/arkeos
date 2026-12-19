"use client";
import { useEffect, useState } from "react";
import * as db from "@/lib/db";
import { NAV } from "@/lib/data";
import type { AnalyticsSummary } from "@/lib/types";
import { PanelHead, SlideText } from "./shared";

const RANGES = [7, 30, 90] as const;

const page_label = (page: string) => {
  const nav = NAV.find((n) => (n.href === "/" ? "index.html" : `${n.href.slice(1)}.html`) === page);
  if (nav) return nav.label;
  const base = page.replace(/\.html$/, "");
  if (base.startsWith("projects/")) return `Case Study: ${base.slice(9)}`;
  return base[0].toUpperCase() + base.slice(1);
};

const short_day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

function RankList({ title, rows, empty }: { title: string; rows: { name: string; value: number }[]; empty: string }) {
  const top = rows.reduce((m, r) => Math.max(m, r.value), 0);
  return (
    <section className="rank-list" aria-label={title}>
      <h3 className="rank-list__title">{title}</h3>
      {rows.length === 0 ? (
        <p className="admin-empty">{empty}</p>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.name} className="rank-list__row">
              <span className="rank-list__name" title={r.name}>{r.name}</span>
              <span className="rank-list__bar" aria-hidden="true"><span style={{ width: `${top ? (r.value / top) * 100 : 0}%` }} /></span>
              <span className="rank-list__val">{r.value}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AnalyticsPanel() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState("");
  const [unread, setUnread] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    setData(null);
    setError("");
    db.dbAnalyticsSummary(days)
      .then((d) => live && setData(d))
      .catch(() => live && setError("Could not load analytics. Run db/schema.sql if this is the first time."));
    return () => { live = false; };
  }, [days]);

  useEffect(() => {
    db.dbCount("inquiries", "status=eq.unread").then(setUnread).catch(() => {});
  }, []);

  const n = (v: number | undefined) => (data ? String(v ?? 0) : "—");
  const conversion = data && data.visits > 0 ? `${Math.round((data.inquiries / data.visits) * 1000) / 10}%` : "—";
  const peak = data ? data.daily.reduce((m, d) => Math.max(m, d.views), 0) : 0;
  const cards: [string, string][] = [
    ["Page Views", n(data?.views)],
    ["Visits", n(data?.visits)],
    ["Inquiries", n(data?.inquiries)],
    ["Visit To Inquiry", conversion],
  ];

  return (
    <div className="admin-panel" id="panel-analytics" style={{ display: "block" }}>
      <PanelHead
        title="ANALYTICS"
        sub={`Last ${days} days. A visit is one browser tab session.${unread ? ` Unread inquiries: ${unread}.` : ""}`}
        error={error}
      />
      <div className="admin-filters" role="radiogroup" aria-label="Date range">
        {RANGES.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={days === r} className={`filter-btn${days === r ? " active" : ""}`} onClick={() => setDays(r)}>
            {r} Days
          </button>
        ))}
      </div>

      <div className="analytics-grid" role="list" aria-busy={!data && !error}>
        {cards.map(([label, val]) => (
          <div key={label} className="analytics-card" role="listitem">
            <p className="analytics-card__label"><SlideText>{label}</SlideText></p>
            <p className="analytics-card__val"><SlideText>{val}</SlideText></p>
          </div>
        ))}
      </div>

      {data && (
        <>
          <section className="analytics-chart" aria-label="Daily page views">
            <h3 className="rank-list__title">Daily Page Views</h3>
            <div
              className="daily-bars"
              role="img"
              aria-label={`Daily page views for the last ${days} days. Total ${data.views}. Busiest day ${peak} views.`}
            >
              {data.daily.map((d) => (
                <span key={d.day} className="daily-bars__col" title={`${short_day(d.day)}: ${d.views}`}>
                  <span className="daily-bars__bar" style={{ height: `${peak ? Math.max(2, (d.views / peak) * 100) : 2}%` }} />
                </span>
              ))}
            </div>
            <div className="daily-bars__axis" aria-hidden="true">
              <span>{data.daily[0] ? short_day(data.daily[0].day) : ""}</span>
              <span>{data.daily.length ? short_day(data.daily[data.daily.length - 1].day) : ""}</span>
            </div>
          </section>

          <div className="rank-grid">
            <RankList title="Top Pages" rows={data.pages.map((p) => ({ name: page_label(p.page), value: p.views }))} empty="No page views yet." />
            <RankList title="Top Sources" rows={data.sources.map((s) => ({ name: s.source, value: s.visits }))} empty="No outside sources yet. Direct visits are not listed." />
          </div>
        </>
      )}

      <p style={{ fontSize: "0.72rem", color: "var(--color-muted)", lineHeight: 1.7 }}>
        Logged from every public page: page path, time, the website that sent the visitor (name only) and a random code that lasts until the tab closes.
      </p>
    </div>
  );
}
