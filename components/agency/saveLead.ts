"use client";

import { useEffect, useRef, useState } from "react";
import { activeDetails, campaignKeys, type Lead, type Source } from "./lead";
import { cleanText } from "./enquiry";

const campaignStorage = "beyond-framez:campaign";

function campaign() {
  const params = new URLSearchParams(location.search);
  const values: Record<string, string> = {};
  for (const key of campaignKeys) {
    const value = cleanText(params.get("utm_" + key.slice(3).toLowerCase()), 150);
    if (value) values[key] = value;
  }
  try {
    if (Object.keys(values).length) sessionStorage.setItem(campaignStorage, JSON.stringify(values));
    else {
      const cached = JSON.parse(sessionStorage.getItem(campaignStorage) || "{}");
      for (const key of campaignKeys) values[key] = cleanText(cached?.[key], 150);
    }
  } catch {
    // The current page still works when session storage is unavailable.
  }
  return values;
}

export function useCampaign() {
  useEffect(() => { campaign(); }, []);
}

function requestId() {
  // Mobile browsers on a local HTTP preview may expose getRandomValues without randomUUID.
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function useSubmission(source: Source) {
  useCampaign();
  const last = useRef({ body: "", id: "" });
  const pending = useRef(false);
  const [leadId, setLeadId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [challenge, setChallenge] = useState(0);
  const [token, setToken] = useState("");

  function reset() {
    setLeadId("");
    setError("");
    setToken("");
    last.current = { body: "", id: "" };
  }

  async function submit(data: Lead, form: HTMLFormElement) {
    if (pending.current || leadId) return;
    if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && !token) {
      setError("Please complete the security check first.");
      return;
    }
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const payload = { source, ...data, serviceDetails: activeDetails(data), ...campaign() };
      const body = JSON.stringify(payload);
      if (body !== last.current.body) last.current = { body, id: requestId() };
      const response = await fetch("/api/agency/enquiries", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload, requestId: last.current.id, turnstileToken: token,
          faxNumber: new FormData(form).get("faxNumber") ?? "",
        }),
        credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(38000),
      });
      if (response.status === 429) return setError("Please wait a minute before trying again.");
      if (response.status === 400) return setError("Check your answers and try again.");
      if (response.status === 403) return setError("The security check failed. Please try again.");
      if (response.ok) {
        const result = await response.json();
        if (result?.success === true && typeof result.leadId === "string" && result.leadId) {
          setLeadId(result.leadId);
          return;
        }
      }
      throw new Error();
    } catch {
      setError("We couldn’t confirm your enquiry. Your answers are still here. Please retry or use WhatsApp.");
    } finally {
      pending.current = false;
      setSaving(false);
      setToken("");
      setChallenge(value => value + 1);
    }
  }

  return { submit, saving, leadId, error, setError, reset, challenge, token, setToken };
}

export type Submission = ReturnType<typeof useSubmission>;
