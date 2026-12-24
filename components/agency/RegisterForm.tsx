"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, MessageCircle } from "lucide-react";
import { useRef, useState } from "react";
import { budgets, empty, methods, stages, timelines, unnamed, type Lead } from "./lead";
import { ChoiceList, Field, ServiceDetails, ServicePicker, validate, type Editor } from "./LeadFields";
import { Consent, LeadSuccess, SubmitButton, Summary } from "./LeadReview";
import { useSubmission } from "./saveLead";
import { directChat } from "./whatsapp";
import a from "./agency.module.css";
import s from "./lead.module.css";

export function CopyRegistrationLink() {
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");
  return (
    <div className={s.copy}>
      <button type="button" onClick={async () => {
        const link = window.location.origin + "/register";
        try {
          await navigator.clipboard.writeText(link);
          setCopied(true);
          setTimeout(() => setCopied(false), 2300);
        } catch {
          setUrl(link);
        }
      }}>
        {copied ? <Check size={16} /> : <Copy size={16} />}
        <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
      </button>
      {url && <input aria-label="Registration link" value={url} readOnly onFocus={e => e.target.select()} />}
    </div>
  );
}

const steps = [
  ["Personal information", "How can we reach you?", "Tell us who to contact about your project."],
  ["Business information", "About your business", "Share what you know so far. Only the business name is required."],
  ["Service requirements", "What do you need?", "Choose one or more services and tell us what you have in mind."],
  ["Budget & timeline", "Plan your project", "Both estimates are optional. These ranges describe your budget and don’t represent our prices."],
  ["Review & submit", "Review your enquiry", "Check your answers and choose how you’d like us to get in touch."],
];

export default function RegisterForm({ initialService }: { initialService?: string }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Lead>({ ...empty, services: initialService ? [initialService] : [] });
  const previousName = useRef("");
  const submission = useSubmission("registration");
  const panel = useRef<HTMLDivElement>(null);
  const { leadId, saving } = submission;
  const editor: Editor = {
    data, change(patch) {
      setData(value => ({ ...value, ...patch }));
      submission.setError("");
    },
  };
  const final = step === steps.length - 1;

  function go(index: number) {
    if (saving) return;
    submission.setError("");
    setStep(index);
    requestAnimationFrame(() => {
      const element = panel.current;
      if (!element) return;
      element.focus({ preventScroll: true });
      if (element.getBoundingClientRect().top < 0 || window.innerWidth < 900) element.scrollIntoView({ block: "start" });
    });
  }

  return (
    <div className={s.layout}>
      <aside className={s.intro}>
        <div className={a.kicker}>Business registration</div>
        <h1>Start your <br />project<span>.</span></h1>
        <ol aria-label="Registration progress">
          {steps.map(([label], index) => (
            <li key={label} aria-current={!leadId && index === step ? "step" : undefined}
              data-done={!!leadId || index < step}>
              <span>{leadId || index < step ? <Check size={15} /> : "0" + (index + 1)}</span>{label}
            </li>
          ))}
        </ol>
        <a href={directChat} target="_blank" rel="noopener noreferrer" className={s.help}>
          <MessageCircle size={17} /> Prefer WhatsApp? <ArrowUpRight size={15} />
        </a>
      </aside>
      <div className={s.panel} ref={panel} tabIndex={-1} aria-label={leadId ? "Submitted" : steps[step][0]} role="region">
        {leadId ? <LeadSuccess leadId={leadId} data={data} /> : <>
          <div className={s.progress}>
            <span>Step 0{step + 1} / 05</span>
            <div role="progressbar" aria-label="Registration" aria-valuenow={step + 1} aria-valuemin={0} aria-valuemax={5}>
              <div style={{ width: (step + 1) * 20 + "%" }} />
            </div>
          </div>
          <form key={step} className={s.stage} method="post" noValidate onSubmit={event => {
            event.preventDefault();
            if (saving || !validate(event.currentTarget, data)) return;
            if (!final) go(step + 1);
            else void submission.submit(data, event.currentTarget);
          }}>
            <h2>{steps[step][1]}</h2>
            <p>{steps[step][2]}</p>
            <fieldset className={s.fields} disabled={saving}>
              {step === 0 && <>
                <Field {...editor} name="fullName" label="Full name" autoComplete="name" placeholder="Your full name" required />
                <Field {...editor} name="mobile" label="Mobile / WhatsApp number" autoComplete="tel" placeholder="+91 00000 00000" required />
                <Field {...editor} name="email" label="Email address (optional)" autoComplete="email" placeholder="you@company.com" />
              </>}
              {step === 1 && <>
                <div>
                  <Field {...editor} name="businessName" label="Business or brand name" autoComplete="organization"
                    disabled={data.businessName === unnamed} required />
                  <label className={s.unnamed}>
                    <input type="checkbox" checked={data.businessName === unnamed} onChange={event => {
                      if (event.target.checked) previousName.current = data.businessName;
                      editor.change({ businessName: event.target.checked ? unnamed : previousName.current });
                    }} />
                    My business doesn’t have a name yet
                  </label>
                </div>
                <div className={s.grid}>
                  <Field {...editor} name="industry" label="Industry or category" placeholder="e.g. Hospitality" />
                  <Field {...editor} name="location" label="City and state" placeholder="City, State" />
                  <Field {...editor} name="businessStage" label="Business stage" choices={stages} />
                  <Field {...editor} name="website" label="Website URL" placeholder="https://" autoComplete="url" />
                </div>
                <Field {...editor} name="socialMedia" label="Social media links" rows={2} placeholder="One full URL per line" />
              </>}
              {step === 2 && <>
                <ServicePicker {...editor} />
                <Field {...editor} name="businessGoal" label="Primary business goal" placeholder="What would success look like?" />
                <Field {...editor} name="requirements" label="Project requirements" required rows={4}
                  placeholder="What should we create for you?" />
                {!!data.services.length && <p>Optional details for your selected services</p>}
                <ServiceDetails {...editor} />
              </>}
              {step === 3 && <>
                <ChoiceList {...editor} name="budget" label="Estimated project budget" choices={budgets} />
                <ChoiceList {...editor} name="timeline" label="Preferred timeline" choices={timelines} />
              </>}
              {final && <>
                <Summary data={data} edit={go} />
                <Field {...editor} name="preferredContact" label="Preferred contact method" choices={methods} required />
                {(data.preferredContact === "Email" || data.email) && <Field {...editor} name="email" label="Email address"
                  autoComplete="email" required={data.preferredContact === "Email"} />}
                <Field {...editor} name="referralSource" label="How did you hear about us?" placeholder="Referral, Instagram, Google…" />
                <Consent {...editor} submission={submission} marketing />
              </>}
              <div className={s.actions}>
                {step > 0 && <button type="button" className={s.back} onClick={() => go(step - 1)}><ArrowLeft size={17} /> Back</button>}
                {!step && <small>* Required fields</small>}
                {final ? <SubmitButton submission={submission} label="Submit business enquiry" /> :
                  <button className={a.primary} type="submit">Continue <ArrowRight size={17} /></button>}
              </div>
            </fieldset>
          </form>
        </>}
      </div>
    </div>
  );
}
