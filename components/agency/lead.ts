import { cleanText } from "./enquiry";
import { services } from "./offerings";

export const budgets = [
  "Below ₹10,000", "₹10,000–₹25,000", "₹25,000–₹50,000", "₹50,000–₹1,00,000",
  "₹1,00,000–₹5,00,000", "Above ₹5,00,000", "Need consultation",
];
export const timelines = ["Immediately", "Within 2 weeks", "Within a month", "Within 3 months", "Just exploring"];
export const stages = ["Planning", "Newly launched", "Existing", "Expanding", "Rebranding"];
export const methods = ["WhatsApp", "Phone", "Email"];
export const unnamed = "Not yet named";

// The studio lists web and apps together. Ask about each separately in a brief.
export const options = [
  ...services.flatMap(({ id, title }): { id: string; title: string }[] => {
    if (id === "web") return [{ id, title: "Website Development" }, { id: "app", title: "App Development" }];
    if (id === "marketing") return [{ id, title }, { id: "social", title: "Social Media Management" }];
    return [{ id, title }];
  }),
  { id: "growth", title: "Complete Business Growth Package" },
  { id: "other", title: "Other" },
];

export type Detail = { name: string; label: string; choices?: string[]; type?: "date" | "links"; hint?: string };
const production: Detail[] = [
  { name: "videoType", label: "Video type", hint: "Brand film, event, documentary…" },
  { name: "shootLocation", label: "Shoot location" },
  { name: "expectedDate", label: "Expected shoot date", type: "date" },
  { name: "duration", label: "Final video length" },
];
const editing: Detail[] = [
  { name: "contentType", label: "Content type" }, { name: "quantity", label: "Number of videos" },
  { name: "duration", label: "Length per video" }, { name: "style", label: "Editing style" },
];
export const details: Record<string, Detail[]> = {
  web: [
    { name: "websiteType", label: "Website type", hint: "Portfolio, online store…" },
    { name: "domain", label: "Do you own a domain?", choices: ["Yes", "No", "Unsure"] },
    { name: "scope", label: "Project type", choices: ["New website", "Redesign"] },
    { name: "features", label: "Website features", hint: "Bookings, payments…" },
  ],
  app: [
    { name: "platforms", label: "App platforms", hint: "iOS, Android, web…" },
    { name: "appType", label: "Application type" }, { name: "features", label: "App features" },
  ],
  marketing: [
    { name: "audience", label: "Target audience" }, { name: "location", label: "Target location" },
    { name: "goals", label: "Campaign goals" }, { name: "adBudget", label: "Separate ad budget", hint: "Monthly media spend" },
  ],
  social: [
    { name: "platforms", label: "Social platforms" }, { name: "accounts", label: "Existing accounts" },
    { name: "content", label: "Content requirements" },
  ],
  production, editing, hospitality: production, reels: editing,
  motion: [
    { name: "animationType", label: "Animation type" }, { name: "duration", label: "Animation length" },
    { name: "references", label: "Reference links", type: "links" },
  ],
  branding: [{ name: "deliverables", label: "Design deliverables", hint: "Logo, brand guide, packaging…" }],
  growth: [{ name: "priorities", label: "Growth priorities" }],
  other: [{ name: "service", label: "Which other service?" }],
};

export const limits = {
  fullName: 100, mobile: 32, email: 254, businessName: 160, industry: 120, location: 160,
  businessStage: 32, website: 500, socialMedia: 1000, businessGoal: 300, requirements: 2000,
  budget: 64, timeline: 32, preferredContact: 16, referralSource: 150,
};
export type TextKey = keyof typeof limits;
export type Lead = Record<TextKey, string> & {
  services: string[];
  serviceDetails: Record<string, Record<string, string>>;
  consent: boolean;
  marketingConsent: boolean;
};
export type Source = "registration" | "contact" | "chatbot";
export const empty: Lead = {
  fullName: "", mobile: "", email: "", businessName: "", industry: "", location: "", businessStage: "",
  website: "", socialMedia: "", services: [], businessGoal: "", requirements: "", serviceDetails: {},
  budget: "", timeline: "", preferredContact: "WhatsApp", referralSource: "", consent: false, marketingConsent: false,
};
export const campaignKeys = ["utmSource", "utmMedium", "utmCampaign", "utmContent", "utmTerm"] as const;

export function selected(data: Lead) {
  return options.filter(item => data.services.includes(item.title));
}

export function activeDetails(data: Lead) {
  return Object.fromEntries(selected(data).flatMap(({ id }) => {
    const values = data.serviceDetails[id];
    if (!values) return [];
    const entries = Object.entries(values).filter(([, value]) => value.trim());
    return entries.length ? [[id, Object.fromEntries(entries)]] : [];
  }));
}

export function mobileNumber(value: string) {
  if (!/^\+?[\d ().-]+$/.test(value.trim())) return "";
  const digits = value.replace(/[ ().-]/g, "");
  return /^\+?\d{10,15}$/.test(digits) ? digits : "";
}

export function validLink(value: string) {
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && !/\s/.test(value) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validLinks(value: string) {
  return value.split(/\r?\n/).every(line => !line.trim() || validLink(line.trim()));
}

const choices: Partial<Record<TextKey, string[]>> = {
  businessStage: stages, budget: budgets, timeline: timelines, preferredContact: methods,
};

export function textIssue(key: TextKey, value: string, required = false) {
  const text = cleanText(value, limits[key], key === "socialMedia" || key === "requirements");
  if (!text && value.trim()) return "Shorten this entry or remove unsupported characters.";
  if (!text) return required ? "Please complete this field." : "";
  if (choices[key] && !choices[key].includes(text)) return "Choose one of the listed options.";
  if (key === "mobile" && !mobileNumber(text)) return "Enter 10 to 15 digits, with an optional + prefix.";
  if (key === "email" && !/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(text)) return "Enter a valid email address.";
  if (key === "website" && !validLink(text)) return "Enter a full URL beginning with https:// or http://.";
  if (key === "socialMedia" && !validLinks(text)) return "Enter one full URL per line, including https://.";
  return "";
}

export function messageFor(data: Lead, leadId: string) {
  return [
    "Hello Beyond Framez! I’d like to discuss my project.",
    "Reference: " + leadId, "Name: " + data.fullName.trim(),
    ...(data.businessName ? ["Business: " + data.businessName.trim()] : []),
    "Services: " + data.services.join(", "), "Budget: " + (data.budget || "Not specified"),
    "", "Project requirements", data.requirements.trim(),
  ].join("\n");
}
