"use client";

import { useState } from "react";
import { empty, type Lead } from "./lead";
import { ServicePicker, Field, validate, type Editor } from "./LeadFields";
import { Consent, LeadSuccess, SubmitButton } from "./LeadReview";
import { useSubmission } from "./saveLead";
import s from "./contact.module.css";

export default function ContactForm({ initialService }: { initialService?: string }) {
  const initial: Lead = { ...empty, preferredContact: "Email", services: initialService ? [initialService] : [] };
  const [data, setData] = useState(initial);
  const submission = useSubmission("contact");
  const editor: Editor = {
    data, change(patch) {
      submission.setError("");
      setData(value => ({ ...value, ...patch }));
    },
  };
  if (submission.leadId) return <LeadSuccess data={data} leadId={submission.leadId}
    restart={() => { submission.reset(); setData(initial); }} />;

  return (
    <form className={s.form} method="post" noValidate onSubmit={event => {
      event.preventDefault();
      if (validate(event.currentTarget, data)) void submission.submit(data, event.currentTarget);
    }}>
      <fieldset disabled={submission.saving}>
        <div className={s.pair}>
          <Field {...editor} name="fullName" label="Full name" placeholder="Your name" autoComplete="name" required />
          <Field {...editor} name="mobile" label="Mobile / WhatsApp" placeholder="+91 00000 00000" autoComplete="tel" required />
          <Field {...editor} name="email" label="Email address" placeholder="you@example.com" autoComplete="email" required />
          <Field {...editor} name="businessName" label="Business (optional)" placeholder="Your business" autoComplete="organization" />
        </div>
        <ServicePicker {...editor} />
        <Field {...editor} name="requirements" label="Message" placeholder="Tell us about your project or enquiry…" required rows={4} />
        <Consent {...editor} submission={submission} />
        <SubmitButton submission={submission} label="Send message" />
      </fieldset>
    </form>
  );
}
