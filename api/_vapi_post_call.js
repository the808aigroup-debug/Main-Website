// Vapi "808 Live Phone Demo (Vapi)" -> Slack #ai-receptionist-summary.
// Reuses the existing Slack sender (SLACK_AI_RECEPTIONIST_WEBHOOK_URL) from _caddie.js.
// Slack only. Nothing here writes to GoHighLevel, sends texts, emails, or calls.
// Files starting with "_" are not deployed as their own route.
//
// Env var names (values live only in Vercel, never in this file):
//   SLACK_AI_RECEPTIONIST_WEBHOOK_URL  Slack incoming webhook for #ai-receptionist-summary
//   VAPI_WEBHOOK_SECRET                optional; when set, require a matching X-Vapi-Secret header

import { postToSlack, slackEscape, prettyPhone, safeEqual } from "./_caddie.js";

export const VAPI_ASSISTANT_ID = "10725f4d-b1c8-42ab-8d80-83123acbdce2";
export const VAPI_SOURCE = "Vapi - 808 Live Phone Demo";
export const VAPI_PHONE_NUMBER = "+18087077638";

const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").slice(0, max) : "");

function firstString(...vals) {
  for (const v of vals) {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  return "";
}

function hstFromIso(iso) {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "unknown time";
  return new Date(ms).toLocaleString("en-US", { timeZone: "Pacific/Honolulu", dateStyle: "medium", timeStyle: "short" }) + " HST";
}

function formatDuration(secs) {
  const s = Math.max(0, Math.round(Number(secs) || 0));
  const m = Math.floor(s / 60);
  return m === 0 ? s + "s" : m + "m " + (s % 60) + "s";
}

function durationSeconds(message) {
  const call = (message && message.call) || {};
  const started = Date.parse(firstString(message && message.startedAt, call.startedAt));
  const ended = Date.parse(firstString(message && message.endedAt, call.endedAt));
  if (Number.isFinite(started) && Number.isFinite(ended) && ended >= started) {
    return Math.round((ended - started) / 1000);
  }
  const direct = Number(firstString(message && message.durationSeconds, call.durationSeconds, message && message.duration, call.duration));
  if (Number.isFinite(direct) && direct >= 0) return direct;
  const ms = Number(firstString(message && message.durationMs, call.durationMs));
  if (Number.isFinite(ms) && ms >= 0) return ms / 1000;
  return 0;
}

function recordingUrl(message) {
  const artifact = (message && message.artifact) || {};
  const call = (message && message.call) || {};
  const callArtifact = call.artifact || {};
  const recording = artifact.recording || callArtifact.recording || {};
  const mono = recording.mono || {};
  return firstString(
    artifact.presignedMonoUrl,
    callArtifact.presignedMonoUrl,
    artifact.recordingUrl,
    callArtifact.recordingUrl,
    message && message.recordingUrl,
    call.recordingUrl,
    mono.combinedUrl,
    recording.stereoUrl,
    artifact.stereoRecordingUrl,
    callArtifact.stereoRecordingUrl,
    artifact.presignedStereoUrl,
    callArtifact.presignedStereoUrl,
  );
}

export function assistantIdFrom(message) {
  const call = (message && message.call) || {};
  const assistant = (message && message.assistant) || {};
  return firstString(assistant.id, call.assistantId, message && message.assistantId);
}

export function buildVapiCall(message) {
  const m = message || {};
  const call = m.call || {};
  const customer = m.customer || call.customer || {};
  const analysis = m.analysis || call.analysis || {};
  const startedAt = firstString(m.startedAt, call.startedAt);
  return {
    callId: clean(firstString(call.id, m.callId), 80),
    assistantId: assistantIdFrom(m),
    callerNumber: clean(firstString(customer.number, call.customer && call.customer.number, m.phoneNumber && m.phoneNumber.number), 40),
    started: startedAt ? hstFromIso(startedAt) : "unknown time",
    duration: formatDuration(durationSeconds(m)),
    endedReason: clean(firstString(m.endedReason, call.endedReason), 120) || "unknown",
    summary: clean(firstString(analysis.summary, m.summary, call.summary, call.analysis && call.analysis.summary), 4000),
    recordingUrl: clean(recordingUrl(m), 2000),
  };
}

export function buildVapiSlack(c, { test = false } = {}) {
  const e = slackEscape;
  const lines = [
    (test ? "*TEST - " : "*") + "New call to 808-707-7638 (" + VAPI_SOURCE + ")*",
    e(c.started) + " · " + e(c.duration),
    "",
    "*Source:* " + e(VAPI_SOURCE),
    "*Caller number:* " + e(c.callerNumber ? prettyPhone(c.callerNumber) : "not captured"),
    "*Ended reason:* " + e(c.endedReason || "unknown"),
  ];
  if (c.summary) lines.push("", "*Summary:* " + e(c.summary));
  else lines.push("", "*Summary:* -");
  if (c.recordingUrl) lines.push("", "<" + c.recordingUrl + "|Recording>");
  if (c.callId) lines.push("", "Call ID: " + e(c.callId));
  return lines.join("\n");
}

export function vapiSecretConfigured() {
  return Boolean(clean(process.env.VAPI_WEBHOOK_SECRET || "", 500));
}

export function verifyVapiSecret(headerValue) {
  const secret = clean(process.env.VAPI_WEBHOOK_SECRET || "", 500);
  if (!secret) return true;
  return safeEqual(headerValue, secret);
}

function safeLog(message) {
  return String(message || "unknown error").replace(/https?:\/\/\S+/gi, "[url]").slice(0, 300);
}

// Always resolves, so Vapi is not given a failing webhook for a Slack error.
export async function handleVapiEndOfCall(message) {
  try {
    const assistantId = assistantIdFrom(message);
    if (assistantId && assistantId !== VAPI_ASSISTANT_ID) {
      return { ok: true, skipped: "other_assistant" };
    }
    const c = buildVapiCall(message);
    const test = /^test[_-]/i.test(c.callId);
    const slack = await postToSlack(buildVapiSlack(c, { test }));
    return { ok: true, agent: "vapi_phone_demo", slack };
  } catch (e) {
    console.error("Vapi Slack summary failed: " + safeLog(e && e.message));
    return { ok: true, agent: "vapi_phone_demo", slack: "failed" };
  }
}
