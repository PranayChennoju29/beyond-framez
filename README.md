This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Agency enquiries

The public forms at `/register`, `/contact` and the rule-based chat submit to `POST /api/agency/enquiries`. The older Supabase endpoint `/api/agency/leads` remains available for its existing clients. The new flow never calls it or uses database credentials. There is no schema change or migration.

### Configuration

Use [.env.example](.env.example) as a reference. Keep existing settings in `.env.local` and set these on the host before building.

| Setting | Use |
| --- | --- |
| `GOOGLE_APPS_SCRIPT_URL` | Private web app URL in the form `https://script.google.com/macros/s/<deployment>/exec`. Use the existing Beyond Framez deployment. |
| `GOOGLE_APPS_SCRIPT_SECRET` | Private matching Apps Script property. Keep it out of client code, version control, query strings, request logs and error reports. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Set to `917981469473`. Rebuild after changing public settings. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` | Optional pair. Set both to enable Cloudflare Turnstile. Missing one key blocks submission. |

If enabled, [Turnstile renders on the form](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/). The [server check](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) requires success, the requesting hostname and the action `agency_enquiry`. Configure allowed hostnames and allow the challenge script and frames in the site's content security policy. The application requests a fresh token on retry. A failed challenge cannot initiate storage.

### Check the Google connection

Run `node scripts/check-agency-connection.mjs` from the project directory. It uses the local Next.js development settings and sends the script only the configured credential and `consent: false`. No visitor details or request ID are included. The expected response rejects the incomplete request during input validation. This does not confirm a spreadsheet write or email delivery.

If authentication fails, confirm the web app URL in [Manage deployments](https://developers.google.com/apps-script/concepts/deployments) and look up the property name read by the deployed `doPost`. In [Project Settings → Script Properties](https://developers.google.com/apps-script/guides/properties#manage_script_properties_manually), compare its value privately with `GOOGLE_APPS_SCRIPT_SECRET` in `.env.local`. Keep any literal dollar signs [escaped for Next.js](https://nextjs.org/docs/app/guides/environment-variables#referencing-other-variables). Rerun the check after saving. Retry the original form with unchanged answers to preserve the request ID.

### How an enquiry is handled

- Share `https://www.beyondframez.com/register` or a service link such as `/register?service=motion`. The copy button excludes tracking and personal information. The last five standard UTM parameters from an agency landing page follow the visitor through that tab's session. Keep personal information out of campaign URLs. The draft itself stays in memory.
- Registration requires a name, mobile number, business name or the unnamed option, services, requirements and contact consent. Email is required for email follow-up and for the contact form. Marketing consent is separate and off by default. Budget ranges represent the customer's estimates.
- The browser sends a unique request ID with source `registration`, `contact` or `chatbot`. Service titles travel as an array. The optional `serviceDetails` object uses the selected IDs in [lead.ts](components/agency/lead.ts) and their allowed fields. The API rejects unrecognized inputs, removes mobile formatting and injects the secret on the server. It follows the [Google Content Service redirect](https://developers.google.com/apps-script/guides/content#redirects) with a body-free GET to `script.googleusercontent.com`.
- The script must store the lead and return JSON with boolean `success: true` and a string `leadId` of 1–100 letters, digits, underscores, dots, slashes, hashes or hyphens. A duplicate must return the original ID with the same success flag. The response to the browser contains only the result, reference and duplicate flag. HTTP 200 alone cannot establish success.
- Apps Script owns the **All Leads**, **Email Logs** and **Dashboard** tabs. It sends the admin notification to beyondframez2801@gmail.com and customer confirmation when an email is supplied. A stored enquiry stays successful if an email fails. The script's hourly trigger handles retries. Next.js sends no mail and cannot confirm delivery. The spreadsheet binding, script permissions, trigger, duplicate locking, mail quotas and escaping of user text in email templates must be checked in Google. Restrict spreadsheet access and keep mobile numbers formatted as text.
- Direct WhatsApp links skip storage. After a successful submission, the draft includes the returned reference, name, business if provided, services, budget and requirements. A visitor must press **Send** in WhatsApp. Opening a link provides no delivery signal. Very long drafts may exceed limits imposed by a browser or messaging client.

### Reliability and deployment checks

The endpoint accepts up to 48 KiB of JSON and checks source, origin, consent, honeypot, field sizes, service selections and formats. It limits attempts to eight per minute per IP per server instance. The hosting proxy should overwrite incoming IP headers and enforce a shared rate limit across instances. Keep request bodies out of logs. Turnstile is recommended for public campaigns.

Each Google attempt has a 14-second timeout. Network errors, timeouts and transient upstream failures allow one repeat with the identical request ID. A manual retry of an unchanged form also reuses the ID. Editing answers creates a new ID at the next submission. Reloading or leaving the page discards the draft and ID. Google must deduplicate request IDs atomically before sending email. Use a host that supports the route's 40-second runtime budget.

Run the following checks with Node.js, Chrome, `tsx` and `playwright-core` available. The browser test uses a local application without Turnstile configured and intercepts every form POST. It runs the actual handler in a separate process with fake configuration and a mock Google transport. The API tests cover the Turnstile verification contract.

```sh
npx tsx --test tests/agency-leads.test.ts tests/agency-enquiries.test.ts
npm run lint
npx tsc --noEmit
npm run build
npm run dev -- --port 3107
```

In a second terminal run `node tests/agency-browser.mjs`. Set `BF_BASE` to override the loopback URL and optionally set `BF_SHOTS` to a local screenshot directory. Test helpers can be installed separately from project dependencies by pointing `NODE_PATH` at a temporary directory's `node_modules` containing `tsx` and `playwright-core`. No real lead or email is needed for these tests.

### Files for the lead integration

| Area | Files |
| --- | --- |
| Configuration and instructions | `.env.example`, `.gitignore`, `README.md` |
| Public pages | `app/register/page.tsx`, `app/contact/page.tsx` |
| Agency API | `app/api/agency/enquiries/route.ts`, `app/api/agency/enquiries/validate.ts`, `app/api/agency/enquiries/apps-script.mjs`, `scripts/check-agency-connection.mjs` |
| Shared form and validation code in `components/agency/` | `lead.ts`, `saveLead.ts`, `LeadFields.tsx`, `LeadReview.tsx`, `LeadProtection.tsx` |
| Forms, chat and navigation in `components/agency/` | `RegisterForm.tsx`, `ContactForm.tsx`, `ChatLauncher.tsx`, `ProjectChat.tsx`, `motion.tsx`, `Shell.tsx` |
| Styles in `components/agency/` | `lead.module.css`, `contact.module.css`, `chat.module.css` |
| Automated checks | `tests/agency-enquiries.test.ts`, `tests/agency-browser.mjs` |
| Existing lint issues fixed | `components/FluidBackground.tsx`, `components/SplashCursor.tsx` |

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
