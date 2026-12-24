import nextEnv from "@next/env";
import { checkConnection } from "../app/api/agency/enquiries/apps-script.mjs";

const explanations = {
  configuration: "Check GOOGLE_APPS_SCRIPT_URL and GOOGLE_APPS_SCRIPT_SECRET in the server environment.",
  access: "Check the Apps Script deployment URL and web app access settings.",
  unavailable: "The script did not return a usable response. Check availability and connectivity.",
  credential: "Apps Script rejected authentication. Match the local secret to the property read by the deployed doPost function.",
  validation: "Apps Script reached input validation as expected. This check does not verify storage or email delivery.",
  unexpected: "The script returned an unexpected response. Check doPost and the deployed version.",
};

try {
  nextEnv.loadEnvConfig(process.cwd(), true, { info() {}, error() {} });
  const result = await checkConnection();
  console.log(explanations[result]);
  if (result !== "validation") process.exitCode = 1;
} catch {
  // Fetch exceptions can include the private URL. Never print the exception or response body.
  console.error(explanations.unavailable);
  process.exitCode = 1;
}
