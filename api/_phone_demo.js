// 808 Agency Phone Demo — All Industries (Grok) -> Slack #ai-receptionist-summary.
// Slack only. Demo callers are NOT written to GoHighLevel by this route, and nothing here
// sends texts, emails or calls. Caddie and Mikey routing in elevenlabs-post-call.js is unchanged.
// Reuses the existing Slack sender (SLACK_AI_RECEPTIONIST_WEBHOOK_URL) from _caddie.js.

import { postToSlack, slackEscape, prettyPhone } from "./_caddie.js";

export const PHONE_DEMO_AGENT_ID = "agent_1301ma3qbzgyeehvcy1jxsx1j676";

const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").slice(0, max) : "");

export function isPhoneDemoAgent(agentId) {
  return Boolean(agentId) && agentId === PHONE_DEMO_AGENT_ID;
}

function dc(analysis, key) {
  const r = (analysis && analysis.data_collection_results) || {};
  const v = r[key] && r[key].value;
  return v === undefined || v === null || v === "" ? "" : clean(String(v), 800);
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

export function buildPhoneDemoCall(data) {
  const a = data.analysis || {};
  const m = data.metadata || {};
  const pc = m.phone_call || {};
  // Never echo an unsupported industry name into Slack.
  let industry = dc(a, "industry");
  if (/hvac|heating|air[\s-]*condition/i.test(industry)) industry = "local service business";
  return {
    conversationId: clean(data.conversation_id || "", 80),
    callerNumber: clean(String(pc.external_number || pc.from_number || pc.caller_id || ""), 40),
    callerName: dc(a, "caller_name"),
    business: dc(a, "business_name"),
    industry,
    island: dc(a, "island"),
    callbackNumber: dc(a, "callback_number"),
    missedCalls: dc(a, "missed_calls_estimate"),
    interest: dc(a, "interest_level"),
    nextStep: dc(a, "next_step"),
    summary: dc(a, "call_summary") || clean(a.transcript_summary || "", 2000),
    started: hst(m.start_time_unix_secs),
    duration: formatDuration(m.call_duration_secs),
  };
}

export function buildPhoneDemoSlack(c, { test = false } = {}) {
  const e = slackEscape;
  const lines = [
    (test ? "*TEST - " : "*") + "New call to 808-707-7638 (808 Agency Phone Demo)*",
    e(c.started) + " · " + e(c.duration),
    "",
    "*Caller:* " + e(c.callerName || "Name not given"),
    "*Caller number:* " + e(c.callerNumber ? prettyPhone(c.callerNumber) : "not captured"),
    "*Business:* " + e(c.business || "-"),
    "*Industry:* " + e(c.industry || "-"),
    "*Island:* " + e(c.island || "-"),
    "*Callback number:* " + e(c.callbackNumber ? prettyPhone(c.callbackNumber) : "-"),
    "*Missed calls/week:* " + e(c.missedCalls || "-"),
    "*Interest:* " + e(c.interest || "-"),
    "*Next step:* " + e(c.nextStep || "-"),
  ];
  if (c.summary) lines.push("", "*Summary:* " + e(c.summary));
  if (c.conversationId) lines.push("", "<https://elevenlabs.io/app/agents/history/" + encodeURIComponent(c.conversationId) + "|Recording and transcript in ElevenLabs>");
  return lines.join("\n");
}

// Always resolves, so ElevenLabs does not retry or disable the webhook.
export async function handlePhoneDemoCall(data) {
  try {
    const c = buildPhoneDemoCall(data);
    const test = /^test[_-]/i.test(c.conversationId);
    const slack = await postToSlack(buildPhoneDemoSlack(c, { test }));
    return { ok: true, agent: "phone_demo", slack };
  } catch (e) {
    console.error("Phone demo Slack summary failed");
    return { ok: true, agent: "phone_demo", slack: "failed" };
  }
}
