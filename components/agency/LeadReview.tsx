"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, MessageCircle, Pencil } from "lucide-react";
import { useEffect, useRef } from "react";
import { details, messageFor, selected, type Lead } from "./lead";
import type { Editor } from "./LeadFields";
import LeadProtection from "./LeadProtection";
import type { Submission } from "./saveLead";
import { chatWithMessage, directChat } from "./whatsapp";
import a from "./agency.module.css";
import s from "./lead.module.css";

export function Summary({ data, edit }: { data: Lead; edit?: (index: number) => void }) {
  const sections: { label: string; rows: [string, string][] }[] = [
    { label: "Personal information", rows: [["Name", data.fullName], ["Mobile", data.mobile], ["Email", data.email]] },
    { label: "Business information", rows: [
      ["Business", data.businessName], ["Industry", data.industry], ["Location", data.location],
      ["Stage", data.businessStage], ["Website", data.website], ["Social links", data.socialMedia],
    ] },
    { label: "Service requirements", rows: [
      ["Services", data.services.join(", ")], ["Goal", data.businessGoal], ["Requirements", data.requirements],
    ] },
    { label: "Budget & timeline", rows: [["Budget", data.budget || "Not specified"], ["Timeline", data.timeline]] },
  ];
  for (const { id, title } of selected(data)) {
    const values = data.serviceDetails[id];
    if (!values) continue;
    for (const field of details[id]) {
      if (values[field.name]?.trim()) sections[2].rows.push([title + " · " + field.label, values[field.name]]);
    }
  }
  return (
    <div className={s.summary}>
      {sections.map(({ label, rows }, index) => (
        <section key={label}>
          {edit && <div className={s.reviewHead}>
            <h3>{label}</h3>
            <button type="button" onClick={() => edit(index)} aria-label={"Edit " + label}>
              <Pencil size={13} /> Edit
            </button>
          </div>}
          <dl>{rows.map(([name, value]) => value.trim() && (
            <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
          ))}</dl>
        </section>
      ))}
    </div>
  );
}

export function Consent({ data, change, marketing, submission }: Editor & { marketing?: boolean; submission: Submission }) {
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (submission.error) alert.current?.scrollIntoView({ block: "nearest" });
  }, [submission.error]);
  return (
    <div className={s.consent}>
      <label><input type="checkbox" name="consent" required checked={data.consent}
        onChange={event => change({ consent: event.target.checked })} />
        I agree that Beyond Framez may store my details and contact me about this enquiry. (Required)
      </label>
      {marketing && <label>
        <input type="checkbox" name="marketingConsent" checked={data.marketingConsent}
          onChange={event => change({ marketingConsent: event.target.checked })} />
        I’d like to receive news and offers from Beyond Framez. (Optional)
      </label>}
      <LeadProtection submission={submission} />
      {submission.error && <div ref={alert} className={s.error} role="alert">
        {submission.error} <a href={directChat} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
      </div>}
    </div>
  );
}

export function SubmitButton({ submission, label }: { submission: Submission; label: string }) {
  return <button className={a.primary} type="submit" disabled={submission.saving}>
    <span aria-live="polite">{submission.saving ? "Submitting…" : submission.error ? "Retry submission" : label}</span>
    <ArrowRight size={17} />
  </button>;
}

export function LeadSuccess({ data, leadId, restart }: { data: Lead; leadId: string; restart?: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <div className={s.success} role="status">
      <CheckCircle2 size={42} strokeWidth={1.5} />
      <h2 tabIndex={-1} ref={heading}>Thank you, {data.fullName.trim().split(/\s+/)[0]}<span>.</span></h2>
      <p>Beyond Framez received your enquiry.</p>
      <div><span>Enquiry reference</span><strong>{leadId}</strong></div>
      <p>{data.services.join(" · ")}</p>
      <a href={chatWithMessage(messageFor(data, leadId))} target="_blank" rel="noopener noreferrer" className={a.primary}>
        <MessageCircle size={18} /> Continue to WhatsApp
      </a>
      <p className={s.note}>Review the draft and tap Send in WhatsApp to share it.</p>
      {restart ? <button type="button" onClick={restart}>Start over <ArrowRight size={15} /></button>
        : <Link href="/">Back to website <ArrowUpRight size={15} /></Link>}
    </div>
  );
}
