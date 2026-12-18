import type { FeedbackCopy } from "./types";

export const feedback: FeedbackCopy = {
  hero: {
    eyebrow: "Client Feedback",
    lines: ["RATE", "YOUR", "PROJECT."],
    sub: "Tell Us How The Project Went. Your Words Help Future Clients.",
    ghost: "REVIEW",
    cta: null,
  },
  info: {
    title: "HOW DID WE DO?",
    body: "Give your honest rating and a few words about working with us. Reviews are checked by the studio before they appear on the site.",
  },
  form: {
    name_label: "Your Name",
    name_placeholder: "Full Name",
    role_label: "Your Role (Optional)",
    role_placeholder: "Job Title",
    company_label: "Company (Optional)",
    company_placeholder: "Company Name",
    project_label: "Project (Optional)",
    project_placeholder: "What We Built For You",
    rating_label: "Your Rating",
    review_label: "Your Review",
    review_placeholder: "Share What It Was Like To Work With Us.",
    submit_label: "Send Review",
    sending_label: "Sending",
    note: "Your review is shown only after it is approved.",
  },
  success: {
    title: "THANK YOU.",
    body: "Your review was sent. It will appear on the site once the studio approves it.",
    back_label: "Back Home",
  },
  errors: {
    required: "Please enter your name, a rating and your review.",
    rating: "Please choose a rating from 1 to 5 stars.",
    network: "Network problem. Please check your connection and try again.",
    server: "Could not send your review. Please try again later.",
  },
};
