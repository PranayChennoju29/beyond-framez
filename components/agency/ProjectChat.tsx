"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, MessageCircle, RotateCcw, X } from "lucide-react";
import { budgets, empty, unnamed, type Lead } from "./lead";
import { ChoiceList, Field, ServicePicker, validate, type Editor } from "./LeadFields";
import { Consent, LeadSuccess, SubmitButton, Summary } from "./LeadReview";
import { useSubmission } from "./saveLead";
import { directChat } from "./whatsapp";
import s from "./chat.module.css";
import l from "./lead.module.css";

const questions = [
  { key: "services", text: "Hi! What can we help you with? Choose as many services as you need." },
  { key: "fullName", text: "What’s your full name?", hint: "Full name", autoComplete: "name" },
  { key: "mobile", text: "What’s your mobile or WhatsApp number?", hint: "Mobile / WhatsApp number", autoComplete: "tel" },
  { key: "businessName", text: "What’s the name of your business?", hint: "Business name", autoComplete: "organization" },
  { key: "budget", text: "What’s your estimated project budget? Choose “Need consultation” if you’re unsure." },
  { key: "requirements", text: "What should we create? Tell us about your goals or deadlines.", hint: "Project requirements", autoComplete: "off" },
] as const;

export default function ProjectChat({ close }: { close: () => void }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Lead>(empty);
  const [typing, setTyping] = useState(true);
  const [error, setError] = useState("");
  const transcript = useRef<HTMLDivElement>(null);
  const prompt = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const submission = useSubmission("chatbot");
  const field = questions[step];
  const { saving, leadId } = submission;
  const editor: Editor = {
    data, change(patch) {
      setData(value => ({ ...value, ...patch }));
      setError("");
      submission.setError("");
    },
  };

  useEffect(() => {
    if (!typing) return;
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 410;
    const timer = window.setTimeout(() => setTyping(false), delay);
    return () => window.clearTimeout(timer);
  }, [typing, step]);

  useEffect(() => {
    const log = transcript.current;
    if (!log) return;
    log.scrollTop = step === 0 ? 0 : field?.key === "budget" && prompt.current
      ? prompt.current.offsetTop - 14 : log.scrollHeight;
    if (!typing && window.matchMedia("(pointer: fine)").matches) {
      form.current?.querySelector<HTMLElement>("input,textarea,fieldset button")?.focus({ preventScroll: true });
    }
  }, [step, typing, field]);

  function go(index: number) {
    setStep(index);
    setError("");
    submission.setError("");
    setTyping(index > step && index < questions.length);
  }

  function restart() {
    if (saving) return;
    setData(empty);
    submission.reset();
    go(0);
  }

  return (
    <div className={s.content}>
      <div className={s.head}>
        <span className={s.logo}><Image src="/beyondl.png" alt="" width={160} height={90} unoptimized /></span>
        <div><h2>Beyond <span>Framez</span></h2><p>Project assistant</p></div>
        {!leadId && step > 0 && <button type="button" disabled={saving} onClick={restart} aria-label="Restart chat"><RotateCcw size={17} /></button>}
        <button type="button" onClick={close} aria-label="Close chat"><X size={20} /></button>
      </div>
      <div className={s.progress} aria-hidden>
        <span style={{ width: ((step + 1) / (questions.length + 1)) * 100 + "%" }} />
      </div>
      {field ? (
        <form method="post" ref={form} noValidate className={s.conversation} onSubmit={event => {
          event.preventDefault();
          if (typing || !validate(event.currentTarget, data)) return;
          if (field.key === "budget" && !data.budget) return setError("Choose an estimate or request a consultation.");
          go(step + 1);
        }}>
          <div className={s.log} ref={transcript}>
            {step === 0 && <div className={s.welcome}>
              <strong>Let’s talk<span>.</span></strong>
              <span>Six questions to build your brief.</span>
            </div>}
            <div role="log" aria-label="Conversation" aria-live="polite">
              {questions.slice(0, step).map(({ key, text }) => (
                <div key={key} className={s.exchange}>
                  <p className={s.bot}>{text}</p>
                  <p className={s.reply}>{key === "services" ? data.services.join(", ") : data[key]}</p>
                </div>
              ))}
              <div key={step} ref={prompt}>
                {typing ? <span className={s.typing} aria-label="Assistant is typing" role="status"><i /><i /><i /></span>
                  : <p className={s.bot}>{field.text}</p>}
              </div>
            </div>
            {!typing && field.key === "services" && <ServicePicker {...editor} />}
            {!typing && field.key === "budget" && <ChoiceList {...editor} name="budget" label="Estimated budget" choices={budgets} />}
          </div>
          <div className={s.composer}>
            {!typing && "hint" in field && <div key={field.key}>
              <Field {...editor} name={field.key} label={field.hint} hideLabel placeholder={field.hint} required
                autoComplete={field.autoComplete} rows={field.key === "requirements" ? 3 : undefined} />
              {field.key === "businessName" && <button className={l.quick} type="button"
                onClick={() => editor.change({ businessName: unnamed })}>Not yet named</button>}
            </div>}
            {error && <p role="alert">{error}</p>}
            <div className={s.actions}>
              {step > 0 && <button type="button" onClick={() => go(step - 1)} aria-label="Previous question">
                <ArrowLeft size={17} /></button>}
              <span>{step + 1} of {questions.length}</span>
              <button type="submit" disabled={typing}>
                {step === questions.length - 1 ? "Review" : "Continue"} <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className={s.review}>
          {leadId ? <LeadSuccess leadId={leadId} data={data} restart={restart} /> :
            <form method="post" onSubmit={event => {
              event.preventDefault();
              void submission.submit(data, event.currentTarget);
            }}>
              <fieldset disabled={saving}>
                <div className={l.reviewHead}>
                  <h3>Your enquiry</h3>
                  <button type="button" onClick={() => go(step - 1)}><ArrowLeft size={15} /> Back</button>
                  <button type="button" onClick={() => go(0)}>Edit</button>
                </div>
                <Summary data={data} />
                <Consent {...editor} submission={submission} />
                <SubmitButton submission={submission} label="Save enquiry" />
              </fieldset>
            </form>}
        </div>
      )}
      {!leadId && <a className={s.direct} href={directChat} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={16} /> Skip to WhatsApp <ArrowUpRight size={15} />
      </a>}
    </div>
  );
}
