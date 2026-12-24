// Server-only transport shared by the route and the local connection check.
export function scriptConfig() {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL?.trim();
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET;
  if (!secret?.trim() || !url || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return null;
  return { url, secret };
}

/** @param {string} url @param {string} body */
export async function send(url, body) {
  const signal = AbortSignal.timeout(14000);
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body,
    signal, redirect: "manual", cache: "no-store",
  });
  if (![301, 302, 303].includes(response.status)) return response;
  // Only retrieve the one-time Google response. Never forward the secret to a redirect.
  const location = URL.parse(response.headers.get("location") || "");
  if (location?.origin !== "https://script.googleusercontent.com" || location.username || location.password) return null;
  return fetch(location, { method: "GET", signal, redirect: "error", cache: "no-store" });
}

export function rejectedCredential(result) {
  return result?.success === false && [result.message, result.error, result.code].some(value =>
    typeof value === "string" && /unauthori[sz]ed|forbidden|invalid (?:api )?(?:key|secret|token)|secret (?:is )?(?:invalid|mismatch)|authentication (?:failed|error)/i.test(value));
}

// Only use for manual diagnostics. No request ID, source, contact data or permission to save.
export async function checkConnection() {
  const config = scriptConfig();
  if (!config) return "configuration";
  const response = await send(config.url, JSON.stringify({ secret: config.secret, consent: false }));
  if (!response || [401, 403].includes(response.status)) return "access";
  if (!response.ok && ![400, 422].includes(response.status)) return "unavailable";
  const result = await response.json();
  if (rejectedCredential(result)) return "credential";
  if (result?.success === false &&
    /consent|request[ _-]?id|full[ _-]?name|mobile|source|required fields/i.test(result.message || result.error || "")) {
    return "validation";
  }
  return "unexpected";
}
