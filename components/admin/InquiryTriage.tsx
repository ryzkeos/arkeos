"use client";
import { useState } from "react";
import * as db from "@/lib/db";
import type { Inquiry, InquiryStatus } from "@/lib/types";
import { msg, type PanelProps } from "./shared";

export const INQUIRY_STATUSES: InquiryStatus[] = ["unread", "read", "replied", "won", "lost"];

const label = (s: string) => s[0].toUpperCase() + s.slice(1);

type Props = Pick<PanelProps, "toast"> & { inquiry: Inquiry; on_change: () => void };

export default function InquiryTriage({ inquiry, toast, on_change }: Props) {
  const [notes, setNotes] = useState(inquiry.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);

  const set_status = async (status: InquiryStatus) => {
    if (busy || status === inquiry.status) return;
    setBusy(true);
    try {
      await db.dbMarkInquiry(inquiry.id, status);
      on_change();
    } catch {
      toast("Failed to update status.", true);
    } finally {
      setBusy(false);
    }
  };

  const save_notes = async () => {
    if (saving) return;
    const value = notes.trim();
    if (value.length > 2000) return toast("Notes are too long. Keep them under 2000 characters.", true);
    setSaving(true);
    try {
      await db.dbUpdate("inquiries", `id=eq.${inquiry.id}`, { notes: value || null });
      on_change();
      toast("Notes saved.");
    } catch (e) {
      toast(msg(e, "Failed to save notes."), true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="inquiry-triage" aria-label="Lead tracking">
      <div className="form-group">
        <span className="admin-field-label" id="iq-status-label">Lead Status</span>
        <div className="admin-filters" role="radiogroup" aria-labelledby="iq-status-label" aria-busy={busy}>
          {INQUIRY_STATUSES.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={inquiry.status === s} disabled={busy} className={`filter-btn${inquiry.status === s ? " active" : ""}`} onClick={() => set_status(s)}>
              {label(s)}
            </button>
          ))}
        </div>
      </div>
      <div className="form-group">
        <label htmlFor="iq-notes">Private Notes</label>
        <textarea id="iq-notes" maxLength={2000} placeholder="Call notes, quote sent, next step…" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <div className="admin-actions admin-actions--end">
        <button className="admin-btn admin-btn--accent" onClick={save_notes} disabled={saving || notes.trim() === (inquiry.notes ?? "").trim()} aria-busy={saving} aria-label="Save notes">{saving ? "Saving…" : "Save Notes"}</button>
      </div>
    </section>
  );
}
