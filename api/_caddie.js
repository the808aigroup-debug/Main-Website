// Caddie (Devin Atkins' personal-line ElevenLabs agent) -> Slack #ai-receptionist-summary.
// Slack only. Caddie callers are never written to the 808 GoHighLevel account, and nothing
// here sends texts, emails or calls. Files starting with "_" are not deployed as their own route.
//
// Env var names (values live only in Vercel, never in this file):
//   SLACK_AI_RECEPTIONIST_WEBHOOK_URL  Slack incoming webhook for #ai-receptionist-summary
//   ELEVENLABS_PERSONAL_AGENT_ID       optional, defaults to Caddie's agent id below
//   TWILIO_AUTH_TOKEN                  optional, used to check Twilio's signature on texts
//   CADDIE_SMS_WEBHOOK_KEY             optional fallback when TWILIO_AUTH_TOKEN is not set

import crypto from "node:crypto";

export const DEFAULT_CADDIE_AGENT_ID = "agent_7101m99efvw2fswsyn8h8bz6dhc5";
export const MIKEY_AGENT_ID = "agent_6801m8vqmwdef34babdp536hd9na";
export const CADDIE_NUMBER = "+18087077638";
const SLACK_TIMEOUT_MS = 5000;

const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").slice(0, max) : "");

export function caddieAgentId() {
  return clean(process.env.ELEVENLABS_PERSONAL_AGENT_ID || "", 120) || DEFAULT_CADDIE_AGENT_ID;
}

export function isCaddieAgent(agentId) {
  const id = caddieAgentId();
  return Boolean(agentId) && agentId === id && agentId !== MIKEY_AGENT_ID;
}

export function slackEscape(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function prettyPhone(raw) {
  const s = clean(String(raw || ""), 40);
  const d = s.replace(/\D/g, "");
  const ten = d.length === 11 && d.startsWith("1") ? d.slice(1) : d.length === 10 ? d : null;
  return ten ? ten.slice(0, 3) + "-" + ten.slice(3, 6) + "-" + ten.slice(6) : s;
}

function hst(unixSecs) {
  if (!unixSecs) return "unknown time";
  return new Date(unixSecs * 1000).toLocaleString("en-US", { timeZone: "Pacific/Honolulu", dateStyle: "medium", timeStyle: "short" }) + " HST";
}

function formatDuration(secs) {
  const s = Math.max(0, Math.round(Number(secs) || 0));
  const m = Math.floor(s / 60);
  return m === 0 ? s + "s" : m + "m " + (s % 60) + "s";
}

function dc(analysis, ...keys) {
  const r = (analysis && analysis.data_collection_results) || {};
  for (const k of keys) {
    const v = r[k] && r[k].value;
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return null;
}

const isTrue = (v) => v === true || v === "true";
const isFalse = (v) => v === false || v === "false";

export function buildCaddieCall(data) {
  const a = data.analysis || {};
  const m = data.metadata || {};
  const pc = m.phone_call || {};
  const callbackNumber = clean(String(dc(a, "callback_number") || ""), 60);
  const rawCb = dc(a, "callback_needed");
  let callback = "Not stated";
  if (isTrue(rawCb)) callback = "Yes";
  else if (isFalse(rawCb)) callback = "No";
  else if (callbackNumber) callback = "Yes (left a callback number)";
  const urgentRaw = dc(a, "urgent");
  const urgency = isTrue(urgentRaw) ? "URGENT" : clean(String(dc(a, "urgency") || ""), 40) || (isFalse(urgentRaw) ? "Not urgent" : "Not stated");
  return {
    conversationId: clean(data.conversation_id || "", 80),
    name: clean(String(dc(a, "caller_name", "lead_name") || ""), 120),
    callerNumber: clean(String(pc.external_number || pc.from_number || pc.caller_id || ""), 40),
    callbackNumber,
    callback,
    urgency,
    category: clean(String(dc(a, "caller_category") || ""), 80),
    reason: clean(String(dc(a, "message_summary", "reason") || ""), 800),
    summary: clean(a.transcript_summary || "", 2000),
    started: hst(m.start_time_unix_secs),
    duration: formatDuration(m.call_duration_secs),
  };
}

export function buildCaddieSlack(c, { test = false } = {}) {
  const lines = [
    (test ? "*TEST - " : "*") + "New call to 808-707-7638 (Caddie)*",
    slackEscape(c.started) + " · " + slackEscape(c.duration),
    "",
    "*Caller:* " + slackEscape(c.name || "Name not given"),
    "*Number:* " + slackEscape(c.callerNumber ? prettyPhone(c.callerNumber) : "not captured"),
    "*Reason:* " + slackEscape(c.reason || c.summary || "-"),
    "*Callback needed:* " + slackEscape(c.callback),
  ];
  if (c.callbackNumber) lines.push("*Callback number:* " + slackEscape(c.callbackNumber));
  lines.push("*Urgency:* " + slackEscape(c.urgency));
  if (c.category) lines.push("*Category:* " + slackEscape(c.category));
  if (c.summary && c.reason) lines.push("", "*Summary:* " + slackEscape(c.summary));
  if (c.conversationId) {
    lines.push("", "<https://elevenlabs.io/app/agents/history/" + encodeURIComponent(c.conversationId) + "|Recording and transcript in ElevenLabs>");
  }
  return lines.join("\n");
}

export function buildSmsSlack({ from, body, numMedia }, { test = false } = {}) {
  const media = Number(numMedia) > 0 ? "\n_(" + Number(numMedia) + " photo/file attached, open it in Twilio)_" : "";
  return (test ? "*TEST* - " : "") + "*New text to 808-707-7638* from " + slackEscape(prettyPhone(from) || "unknown number") + ":\n" + slackEscape(clean(String(body || ""), 3000) || "(no text)") + media;
}

function safeLog(message) {
  return String(message || "unknown error").replace(/https?:\/\/\S+/gi, "[url]").slice(0, 300);
}

export async function postToSlack(text) {
  const url = clean(process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL || "", 500);
  if (!url) return "not_configured";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, unfurl_links: false }),
      signal: AbortSignal.timeout(SLACK_TIMEOUT_MS),
    });
    if (!res.ok) { console.error("Slack post failed with status " + res.status); return "failed"; }
    return "sent";
  } catch (e) {
    console.error("Slack post failed: " + safeLog(e && e.message));
    return "failed";
  }
}

// Always resolves; Caddie calls never make the webhook fail, so ElevenLabs does not retry or disable it.
export async function handleCaddieCall(data) {
  try {
    const c = buildCaddieCall(data);
    const test = /^test[_-]/i.test(c.conversationId);
    const slack = await postToSlack(buildCaddieSlack(c, { test }));
    return { ok: true, agent: "caddie", slack };
  } catch (e) {
    console.error("Caddie Slack summary failed: " + safeLog(e && e.message));
    return { ok: true, agent: "caddie", slack: "failed" };
  }
}

// Twilio: base64(HMAC-SHA1(authToken, fullUrl + each POST param name+value sorted by name)).
export function twilioSignature(authToken, url, params) {
  const data = Object.keys(params).sort().reduce((s, k) => s + k + params[k], url);
  return crypto.createHmac("sha1", authToken).update(data, "utf8").digest("base64");
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a || ""), "utf8");
  const y = Buffer.from(String(b || ""), "utf8");
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}
