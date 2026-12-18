const API = "https://api.resend.com/emails";
const TIMEOUT_MS = 8000;

const key = () => process.env.RESEND_API_KEY?.trim() ?? "";
const from = () => process.env.NOTIFY_FROM_EMAIL?.trim() ?? "";
const to = () => process.env.NOTIFY_TO_EMAIL?.trim() ?? "";

const one_line = (v: string, max = 120) => v.replace(/\s+/g, " ").trim().slice(0, max);

export const notify_enabled = () => !!(key() && from() && to());
export const autoreply_enabled = () => !!(key() && from()) && process.env.NOTIFY_AUTOREPLY?.trim().toLowerCase() === "on";

async function send(payload: { to: string; subject: string; text: string; reply_to?: string }) {
  const res = await fetch(API, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: from(), to: [payload.to], subject: payload.subject, text: payload.text, ...(payload.reply_to ? { reply_to: payload.reply_to } : {}) }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Email failed (${res.status})`);
}

type Inquiry = { name: string; email: string; project_type: string; budget: string; timeline: string; message: string };

export async function notify_inquiry(i: Inquiry, studio: string): Promise<void> {
  const jobs: Promise<void>[] = [];
  if (notify_enabled()) {
    jobs.push(
      send({
        to: to(),
        reply_to: i.email,
        subject: `New inquiry from ${one_line(i.name, 60)}`,
        text: [
          `Name: ${one_line(i.name)}`,
          `Email: ${i.email}`,
          `Project type: ${one_line(i.project_type)}`,
          `Budget: ${one_line(i.budget)}`,
          `Timeline: ${one_line(i.timeline)}`,
          "",
          i.message,
        ].join("\n"),
      })
    );
  }
  if (autoreply_enabled()) {
    jobs.push(
      send({
        to: i.email,
        subject: `We got your message | ${studio}`,
        text: `Hi ${one_line(i.name, 60)},\n\nThanks for reaching out to ${studio}. We received your inquiry and will reply by email soon.\n\n${studio}`,
      })
    );
  }
  await Promise.allSettled(jobs);
}

export async function notify_review(r: { name: string; rating: number; quote: string }): Promise<void> {
  if (!notify_enabled()) return;
  await send({
    to: to(),
    subject: `New ${r.rating} star review from ${one_line(r.name, 60)}`,
    text: `${r.rating} out of 5 stars from ${one_line(r.name)}\n\n${r.quote}\n\nIt is pending. Approve it in the admin panel, Testimonials.`,
  }).catch(() => {});
}
