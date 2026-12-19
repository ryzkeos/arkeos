import type { ProjectsCopy } from "./types";

export const projects: ProjectsCopy = {
  hero: {
    eyebrow: "Selected Work",
    lines: ["THE", "FULL", "PICTURE."],
    sub: "Projects From The Studio, Listed Below.",
    ghost: "WORK",
    cta: null,
  },
  featured: { label: "Featured" },
  more: { label: "Projects", lines: ["ALL", "PROJECTS."], intro: "Featured work first, then the rest of the studio's projects. Switch between cards and a list.", cta: null },
  controls: { view_label: "Project View", cards: "Cards", list: "List", previous: "Previous Project", next: "Next Project", go_to: "Show Project", load_more: "Load More", showing: "Showing {shown} of {total}" },
  case: {
    eyebrow: "Case Study",
    ghost: "CASE",
    client_label: "Client",
    year_label: "Year",
    stack_label: "Built With",
    visit_label: "Visit Live Project",
    back_label: "All Projects",
    challenge: { label: "The Challenge", lines: ["THE", "CHALLENGE."], intro: "", cta: null },
    solution: { label: "Our Approach", lines: ["THE", "SOLUTION."], intro: "", cta: null },
    results: { label: "The Outcome", lines: ["THE", "RESULTS."], intro: "", cta: null },
    review: { label: "Client Review", lines: ["IN THEIR", "WORDS."], intro: "", cta: null },
  },
  empty_text: "No Projects To Show Yet.",
  projects: [],
};
