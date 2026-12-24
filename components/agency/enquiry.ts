import { services } from "./offerings";

export const fields = [
  { key: "name", label: "Your name", question: "Hi! I’ll help you put together a project enquiry. What’s your name?", hint: "Full name", limit: 80 },
  { key: "company", label: "Business name", question: "What’s the name of your business?", hint: "Business or personal project", limit: 120 },
  { key: "services", label: "Interested services", question: "What would you like help with? Choose as many services as you need." },
  { key: "budget", label: "Project budget", question: "What budget do you have in mind? An estimate or range is fine.", hint: "Amount or range, e.g. ₹50,000", limit: 80 },
  { key: "requirements", label: "Project requirements", question: "What would you like us to create? Include any goals or deadlines.", hint: "Describe your project…", limit: 800 },
] as const;

export type Enquiry = {
  name: string;
  company: string;
  services: string[];
  budget: string;
  requirements: string;
};
export const emptyEnquiry: Enquiry = { name: "", company: "", services: [], budget: "", requirements: "" };

export function serviceNames(ids: string[]) {
  return services.filter(item => ids.includes(item.id)).map(item => item.title).join(", ");
}

export function cleanText(value: unknown, limit: number, multiline = false) {
  if (typeof value !== "string" || value.length > limit) return "";
  const text = value.trim().normalize("NFC");
  // Reject control characters, malformed surrogate pairs and multi-line field labels.
  if (/[\uD800-\uDFFF]/u.test(text) || /\p{Cc}/u.test(text.replace(multiline ? /[\n\r\t]/g : /\t/g, ""))) return "";
  return multiline ? text.replace(/\r\n?/g, "\n") : text.replace(/\s+/g, " ");
}

export function parseEnquiry(input: unknown): Enquiry | null {
  if (!input || typeof input !== "object") return null;
  const data = input as Record<string, unknown>;
  const result = { ...emptyEnquiry };
  for (const field of fields) {
    const value = data[field.key];
    if (field.key === "services") {
      if (!Array.isArray(value) || !value.length || value.length > services.length ||
        new Set(value).size !== value.length || value.some(id => !services.some(item => item.id === id))) return null;
      result.services = value;
    } else {
      const text = cleanText(value, field.limit, field.key === "requirements");
      if (!text) return null;
      result[field.key] = text;
    }
  }
  return result;
}

export function messageFor(data: Enquiry) {
  return [
    "Hello Beyond Framez! I’d like to discuss a project.",
    "",
    "Name: " + data.name,
    "Business: " + data.company,
    "Services: " + serviceNames(data.services),
    "Budget: " + data.budget,
    "",
    "Project requirements",
    data.requirements,
  ].join("\n");
}
