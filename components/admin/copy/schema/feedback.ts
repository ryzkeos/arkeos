import type { CopyField } from "../copy_schema";

export const feedback_schema: CopyField[] = [
  { path: "hero.eyebrow", label: "Hero: small label", type: "text", max: 60 },
  { path: "hero.lines", label: "Hero title lines (max 3)", type: "lines", max: 40 },
  { path: "hero.sub", label: "Hero: subtitle", type: "textarea", max: 240 },
  { path: "hero.ghost", label: "Hero: large background word", type: "text", max: 24 },

  { path: "info.title", label: "Info: title", type: "text", max: 60 },
  { path: "info.body", label: "Info: text", type: "textarea", max: 400 },

  { path: "form.name_label", label: "Form: name label", type: "text", max: 40 },
  { path: "form.name_placeholder", label: "Form: name placeholder", type: "text", max: 60 },
  { path: "form.role_label", label: "Form: role label", type: "text", max: 40 },
  { path: "form.role_placeholder", label: "Form: role placeholder", type: "text", max: 60 },
  { path: "form.company_label", label: "Form: company label", type: "text", max: 40 },
  { path: "form.company_placeholder", label: "Form: company placeholder", type: "text", max: 60 },
  { path: "form.project_label", label: "Form: project label", type: "text", max: 40 },
  { path: "form.project_placeholder", label: "Form: project placeholder", type: "text", max: 60 },
  { path: "form.rating_label", label: "Form: rating label", type: "text", max: 40 },
  { path: "form.review_label", label: "Form: review label", type: "text", max: 40 },
  { path: "form.review_placeholder", label: "Form: review placeholder", type: "textarea", max: 240 },
  { path: "form.submit_label", label: "Form: send button label", type: "text", max: 40 },
  { path: "form.sending_label", label: "Form: sending button label", type: "text", max: 40 },
  { path: "form.note", label: "Form: note next to the button", type: "text", max: 120 },

  { path: "success.title", label: "Success: title", type: "text", max: 60 },
  { path: "success.body", label: "Success: text", type: "textarea", max: 300 },
  { path: "success.back_label", label: "Success: button label (empty hides the button)", type: "text", max: 40 },

  { path: "errors.required", label: "Error: missing fields", type: "text", max: 160 },
  { path: "errors.rating", label: "Error: no rating", type: "text", max: 160 },
  { path: "errors.network", label: "Error: network problem", type: "text", max: 160 },
  { path: "errors.server", label: "Error: server problem", type: "text", max: 160 },
];
