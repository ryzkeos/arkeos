import type { ServicesCopy } from "./types";

export const services: ServicesCopy = {
  hero: {
    eyebrow: "What We Offer",
    lines: ["OUR", "CORE", "SERVICES."],
    sub: "What We Do And How We Work With Clients.",
    ghost: "SERVICES",
    cta: null,
  },
  capabilities: { label: "Our Capabilities", lines: ["WHAT", "WE DO."], intro: "Design, build and animation under one roof. Each service is planned around your goals, so every piece fits the whole and nothing is wasted.", cta: { label: "Start a Project", href: "/contact" } },
  process: { label: "How We Work", lines: ["THE", "PROCESS."], intro: "A clear process keeps projects calm and on time. You know what happens next at every step, and you can see progress without chasing us for updates.", cta: null },
  process_steps: [
    { title: "Discovery", desc: "We Learn Your Goals, Your Users And Your Limits Before We Write Any Code." },
    { title: "Strategy", desc: "We Agree On Scope, Structure And A Clear Plan With Fixed Milestones." },
    { title: "Execution", desc: "We Build In Small Steps And Show Progress Often, So There Are No Surprises." },
    { title: "Delivery", desc: "We Launch, Hand Over Everything And Stay Available For Support." },
  ],
  faq: { label: "Questions", lines: ["GOOD", "TO KNOW."], intro: "Straight answers to the questions clients ask most before they start a project.", cta: { label: "Ask Us Anything", href: "/contact" } },
  faq_items: [
    { question: "How does a project start?", answer: "You send the brief on the contact page. We reply, ask our questions and agree on a plan with fixed milestones before any work begins." },
    { question: "What do I get at the end?", answer: "Clean code, clear notes and every file we made, so your project never depends on us." },
    { question: "Do you support the project after launch?", answer: "Yes, if you want us to. We stay available for support, and you are never locked in." },
    { question: "How do you handle my data?", answer: "We collect only what is needed and keep it safe. Privacy comes first in everything we build." },
    { question: "What does a project cost?", answer: "Every project is priced to its scope. Share your budget range on the contact form and we will say plainly what is possible and how long it takes." },
  ],
  services: [],
  empty_text: "No Services Listed Yet.",
};
