import type { PrivacyCopy } from "./types";

export const privacy: PrivacyCopy = {
  label: "Legal",
  title: "PRIVACY POLICY",
  updated_label: "Last Updated:",
  sections: [
    {
      heading: "Overview",
      paragraphs: [
        "This page explains what personal data this website collects and how it is handled. {name} is the owner of this website.",
      ],
    },
    {
      heading: "Inquiry Form",
      paragraphs: [
        "When You Send An Inquiry Through The Contact Form, The Following Details Are Stored: Name, Email Address, Project Type, Budget Range, Timeline And Your Message.",
        "This Data Is Used To Read And Answer Your Inquiry.",
      ],
    },
    {
      heading: "Page Views",
      paragraphs: [
        "When a page is opened, the site records the page path, the time of the visit, and the website you came from (the site name only). It also keeps a random visit code in your browser tab that is erased when you close the tab. This lets the studio count visits instead of single page views. These records are not linked to your name or email address.",
      ],
    },
    {
      heading: "Where Data Is Stored",
      paragraphs: [
        "Inquiries and page view records are stored in the studio's hosted database. Access is limited to the studio through its admin panel.",
      ],
    },
    {
      heading: "Your Rights",
      paragraphs: [
        "This website follows the Data Privacy Act of 2012 (Republic Act No. 10173) of the Philippines. Under this law you may ask to see the personal data we hold about you, ask us to correct it, ask us to delete or block it, object to its processing, and withdraw your consent. You may also file a complaint with the National Privacy Commission.",
      ],
    },
    {
      heading: "Contact",
      paragraphs: ["To Make A Request About Your Data, Contact The Studio:"],
    },
  ],
};
