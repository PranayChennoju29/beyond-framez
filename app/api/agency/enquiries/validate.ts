import { cleanText } from "@/components/agency/enquiry";
import {
  campaignKeys, details, empty, limits, mobileNumber, options, selected, textIssue, validLinks,
  type Lead, type TextKey,
} from "@/components/agency/lead";

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function parseDetails(input: unknown, lead: Lead) {
  if (!record(input)) return null;
  const result: Lead["serviceDetails"] = {};
  for (const [id, group] of Object.entries(input)) {
    if (!selected(lead).some(service => service.id === id) || !record(group)) return null;
    const fields: Record<string, string> = {};
    for (const [key, raw] of Object.entries(group)) {
      const field = details[id].find(detail => detail.name === key);
      if (!field || typeof raw !== "string") return null;
      const links = field.type === "links";
      const value = cleanText(raw, links ? 1000 : 300, links);
      if (!value || (field.choices && !field.choices.includes(value)) || (links && !validLinks(value))) return null;
      if (field.type === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value)) return null;
      fields[key] = value;
    }
    result[id] = fields;
  }
  return result;
}

const allowed = new Set([
  ...Object.keys(empty), ...campaignKeys, "requestId", "source", "faxNumber", "turnstileToken",
]);

// Keep the wire contract independent of the form. Never spread untrusted JSON into the Google request.
export function parseSubmission(input: unknown) {
  if (!record(input) || Object.keys(input).some(key => !allowed.has(key))) return null;
  const { source, requestId, services, marketingConsent = false, faxNumber = "", turnstileToken = "" } = input;
  if (source !== "registration" && source !== "contact" && source !== "chatbot") return null;
  if (typeof requestId !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(requestId)) return null;
  if (faxNumber !== "" || input.consent !== true || typeof marketingConsent !== "boolean" ||
    (marketingConsent && source !== "registration")) return null;
  if (typeof turnstileToken !== "string" || turnstileToken.length > 2048) return null;
  if (!Array.isArray(services) || !services.length || services.length > options.length ||
    services.some(value => !options.some(item => item.title === value)) || new Set(services).size !== services.length) return null;

  const lead: Lead = { ...empty, services, consent: true, marketingConsent };
  for (const key of Object.keys(limits) as TextKey[]) {
    const raw = input[key] === undefined ? empty[key] : input[key];
    const required = key === "fullName" || key === "mobile" || key === "requirements" ||
      (key === "businessName" && source !== "contact") ||
      (key === "email" && (source === "contact" || input.preferredContact === "Email")) ||
      key === "preferredContact";
    if (typeof raw !== "string" || raw.length > limits[key] || textIssue(key, raw, required)) return null;
    lead[key] = cleanText(raw, limits[key], key === "requirements" || key === "socialMedia");
  }
  if (lead.preferredContact === "Email" && !lead.email) return null;
  lead.mobile = mobileNumber(lead.mobile);
  const serviceDetails = parseDetails(input.serviceDetails === undefined ? {} : input.serviceDetails, lead);
  if (!serviceDetails) return null;
  const campaign: Record<string, string> = {};
  for (const key of campaignKeys) {
    const raw = input[key] === undefined ? "" : input[key];
    if (typeof raw !== "string" || raw.length > 150) return null;
    const value = cleanText(raw, 150);
    if (!value && raw.trim()) return null;
    campaign[key] = value;
  }
  return { turnstileToken, payload: { requestId, source, ...lead, serviceDetails, ...campaign } };
}
