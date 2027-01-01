// Vapi post-call webhook for "808 Live Phone Demo (Vapi)" on +1 808-707-7638.
// Accepts Vapi server messages. Only type "end-of-call-report" posts a Slack summary
// to #ai-receptionist-summary via the existing SLACK_AI_RECEPTIONIST_WEBHOOK_URL.
// Other message types are ignored with 200. Optional VAPI_WEBHOOK_SECRET is checked
// against the X-Vapi-Secret header when that env var is set.

import { handleVapiEndOfCall, verifyVapiSecret } from "./_vapi_post_call.js";

async function readBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let raw = "";
  if (typeof req.body === "string") raw = req.body;
  else if (Buffer.isBuffer(req.body)) raw = req.body.toString("utf8");
  else {
    const chunks = [];
    for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
    raw = Buffer.concat(chunks).toString("utf8");
  }
  if (!raw) return {};
  return JSON.parse(raw);
}

function header(req, name) {
  const headers = req.headers || {};
  const want = name.toLowerCase();
  for (const k of Object.keys(headers)) {
    if (k.toLowerCase() === want) return headers[k];
  }
  return "";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  if (!verifyVapiSecret(header(req, "x-vapi-secret"))) {
    return res.status(401).json({ ok: false, error: "unauthorized" });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (_) {
    return res.status(400).json({ ok: false, error: "bad_json" });
  }

  const message = body && typeof body === "object" ? (body.message && typeof body.message === "object" ? body.message : body) : null;
  if (!message || message.type !== "end-of-call-report") {
    return res.status(200).json({ ok: true, skipped: "message_type" });
  }

  return res.status(200).json(await handleVapiEndOfCall(message));
}
