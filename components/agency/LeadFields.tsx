"use client";

import { Check } from "lucide-react";
import { details, limits, options, selected, textIssue, validLinks, type Lead, type TextKey } from "./lead";
import s from "./lead.module.css";

export type Editor = { data: Lead; change: (patch: Partial<Lead>) => void };

type FieldProps = Editor & {
  name: TextKey; label: string; required?: boolean; placeholder?: string; autoComplete?: string;
  choices?: string[]; rows?: number; hideLabel?: boolean; disabled?: boolean;
};

export function Field({ data, change, name, label, placeholder, required, autoComplete,
  choices, rows, hideLabel, disabled }: FieldProps) {
  const props = {
    name, value: data[name], placeholder, required, disabled, autoComplete, "aria-label": label,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      event.currentTarget.setCustomValidity("");
      change({ [name]: event.currentTarget.value });
    },
  };
  const type = name === "email" ? "email" : name === "mobile" ? "tel" : name === "website" ? "url" : "text";
  return (
    <label className={s.field}>
      {!hideLabel && <span>{label}{required && <b aria-hidden> *</b>}</span>}
      {choices ? (
        <select {...props}>
          {!required && <option value="">Select an option</option>}
          {choices.map(value => <option key={value}>{value}</option>)}
        </select>
      ) : rows ? <textarea {...props} rows={rows} maxLength={limits[name]} />
        : <input {...props} type={type} maxLength={limits[name]} />}
    </label>
  );
}

export function validate(form: HTMLFormElement, data: Lead) {
  for (const field of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea")) {
    if (field.disabled || !field.name) continue;
    if (Object.hasOwn(limits, field.name)) {
      field.setCustomValidity(textIssue(field.name as TextKey, field.value, field.required));
    }
    if (field.hasAttribute("data-links")) {
      field.setCustomValidity(validLinks(field.value) ? "" : "Enter one full URL per line, including https://.");
    }
  }
  const services = form.querySelector<HTMLElement>("[data-services]");
  if (services && !data.services.length) {
    services.dataset.invalid = "true";
    services.querySelector("button")?.focus();
    services.querySelector("[role=alert]")?.scrollIntoView({ block: "nearest" });
    return false;
  }
  return form.reportValidity();
}

export function ServicePicker({ data, change }: Editor) {
  return (
    <fieldset className={s.services} data-services>
      <legend>Interested services <b aria-hidden>*</b></legend>
      <div>
        {options.map(({ id, title }) => {
          const chosen = data.services.includes(title);
          return <button type="button" key={id} aria-pressed={chosen} onClick={event => {
            event.currentTarget.closest("fieldset")?.removeAttribute("data-invalid");
            change({ services: chosen ? data.services.filter(item => item !== title) : [...data.services, title] });
          }}>{chosen && <Check size={14} />}{title}</button>;
        })}
      </div>
      <p role="alert">Choose at least one service.</p>
    </fieldset>
  );
}

export function ChoiceList({ data, change, name, label, choices }: Editor & {
  name: "budget" | "timeline"; label: string; choices: string[];
}) {
  return (
    <fieldset className={s.services}>
      <legend>{label}</legend>
      <div>{choices.map(choice => <button type="button" key={choice} aria-pressed={data[name] === choice}
        onClick={() => change({ [name]: data[name] === choice ? "" : choice })}>{choice}</button>)}</div>
    </fieldset>
  );
}

export function ServiceDetails({ data, change }: Editor) {
  return selected(data).map(({ id, title }) => (
    <fieldset className={s.detail} key={id}>
      <legend>{title}</legend>
      <div className={s.grid}>
        {details[id].map(({ name, label, choices, type, hint }) => {
          const values = data.serviceDetails[id] || {};
          const props = {
            name: id + "." + name, value: values[name] || "",
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
              event.currentTarget.setCustomValidity("");
              change({ serviceDetails: { ...data.serviceDetails, [id]: { ...values, [name]: event.currentTarget.value } } });
            },
          };
          return (
            <label className={s.field} key={name}>
              <span>{label}</span>
              {choices ? <select {...props}>
                <option value="">Select an option</option>
                {choices.map(value => <option key={value}>{value}</option>)}
              </select> : type === "links"
                ? <textarea {...props} data-links rows={2} maxLength={1000} placeholder="One URL per line" />
                : <input {...props} type={type || "text"} maxLength={300} placeholder={hint} />}
            </label>
          );
        })}
      </div>
    </fieldset>
  ));
}
