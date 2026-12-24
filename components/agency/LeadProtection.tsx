"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import type { Submission } from "./saveLead";
import s from "./lead.module.css";

type Turnstile = {
  render: (container: HTMLElement, config: {
    sitekey: string; action: string; theme: "dark"; size: "flexible" | "compact";
    callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void;
  }) => string;
  remove: (id: string) => void;
};

const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

function Challenge({ setToken }: Pick<Submission, "setToken">) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const api = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!ready || !box.current || !api || !sitekey) return;
    try {
      const id = api.render(box.current, {
        sitekey, action: "agency_enquiry", theme: "dark",
        size: box.current.clientWidth < 300 ? "compact" : "flexible",
        callback(token) { setToken(token); setFailed(false); },
        "expired-callback"() { setToken(""); },
        "error-callback"() { setToken(""); setFailed(true); },
      });
      return () => { api.remove(id); setToken(""); };
    } catch {
      const timer = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(timer);
    }
  }, [ready, setToken]);

  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => setReady(true)} onError={() => setFailed(true)} />
    <div ref={box} />
    {failed && <p className={s.error} role="alert">The security check couldn’t load. Check your connection or use WhatsApp.</p>}
  </>;
}

export default function LeadProtection({ submission }: { submission: Submission }) {
  return <>
    <label className={s.trap} aria-hidden>Leave this blank
      <input type="text" name="faxNumber" autoComplete="off" tabIndex={-1} maxLength={100} />
    </label>
    {sitekey && <Challenge key={submission.challenge} setToken={submission.setToken} />}
  </>;
}
