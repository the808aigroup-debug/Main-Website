// 808 Agency Phone Demo — All Industries (Grok) -> Slack #ai-receptionist-summary.
// After the Slack scorecard (and MP3 recording, when SLACK_BOT_TOKEN is set), the caller is
// also logged in the 808 GoHighLevel sub-account: look up or create by phone, add the tag
// "voice-ai-tested", and attach a short call-summary note. GoHighLevel failures never block
// or change the Slack post. Nothing here sends texts, emails or calls.
// Caddie and Mikey routing in elevenlabs-post-call.js is unchanged.
// Reuses the existing Slack sender (SLACK_AI_RECEPTIONIST_WEBHOOK_URL) from _caddie.js.
// Adds a deterministic post-call scorecard to the summary, and (only when SLACK_BOT_TOKEN is set)
// attaches the MP3 recording in the same channel. Both are non-fatal: the summary always posts.

import { postToSlack, slackEscape, prettyPhone } from "./_caddie.js";
import { scorePhoneDemoData, formatScorecardSlack, redactUnsupported } from "./_phone_demo_scorecard.js";
import { slackBotConfigured, postSummaryWithBot, postNoteWithBot, attachRecording, audioFailureNote } from "./_phone_demo_audio.js";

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

function safeScorecard(data) {
  try {
    return formatScorecardSlack(scorePhoneDemoData(data), slackEscape);
  } catch (_) {
    console.error("Phone demo scorecard failed");
    return "*Scorecard:* unavailable for this call (scoring error).\n_Review: react ✅ Pass or ✏️ Needs Edit after listening_";
  }
}

export function buildPhoneDemoSlack(c, { test = false, scorecard = "", recordingNote = "" } = {}) {
  const e = slackEscape;
  const lines = [
    (test ? "*TEST - " : "*") + "New call to 808-707-7638 (808 Agency Phone Demo)*",
    e(c.started) + " · " + e(c.duration),
    "",
    "*Caller:* " + e(c.callerName || "Name not given"),
    "*Caller number:* " + e(c.callerNumber ? prettyPhone(c.callerNumber) : "not captured"),
    "*Business:* " + e(redactUnsupported(c.business) || "-"),
    "*Industry:* " + e(c.industry || "-"),
    "*Island:* " + e(c.island || "-"),
    "*Callback number:* " + e(c.callbackNumber ? prettyPhone(c.callbackNumber) : "-"),
    "*Missed calls/week:* " + e(c.missedCalls || "-"),
    "*Interest:* " + e(c.interest || "-"),
    "*Next step:* " + e(c.nextStep || "-"),
  ];
  if (c.summary) lines.push("", "*Summary:* " + e(redactUnsupported(c.summary)));
  if (c.conversationId) lines.push("", "<https://elevenlabs.io/app/agents/history/" + encodeURIComponent(c.conversationId) + "|Recording and transcript in ElevenLabs>");
  if (scorecard) lines.push("", scorecard); // already Slack-escaped by formatScorecardSlack
  if (recordingNote) lines.push("", recordingNote);
  return lines.join("\n");
}

// Time budget for fetching + uploading the recording, kept well inside the function timeout.
const AUDIO_BUDGET_MS = 22000;

// --- GoHighLevel call log (808 sub-account only) ---
// Runs only after Slack has been attempted. Any missing token, missing caller number,
// or GHL error is reported in the JSON result and never thrown back to the webhook.
const GHL_BASE = "https://services.leadconnectorhq.com";
const GHL_VERSION = "2021-07-28";
const GHL_LOCATION_ID = "fuWhnQxnkjsbQF5Sx2Ip"; // The 808 AI Group sub-account only
const VOICE_AI_TESTED_TAG = "voice-ai-tested";
const GHL_TIMEOUT_MS = 8000;

function ghlToken() {
  // Repo convention is GHL_PRIVATE_TOKEN. The other names are accepted only as fallbacks.
  return String(process.env.GHL_PRIVATE_TOKEN || process.env.GHL_PIT_TOKEN || process.env.GHL_API_KEY || "").trim();
}

function toE164(raw) {
  const s = String(raw || "").trim();
  const digits = s.replace(/\D/g, "");
  if (digits.length === 10) return "+1" + digits;
  if (digits.length === 11 && digits.startsWith("1")) return "+" + digits;
  if (s.startsWith("+") && digits.length >= 8 && digits.length <= 15) return "+" + digits;
  return null;
}

async function ghl(method, path, token, body) {
  const res = await fetch(GHL_BASE + path, {
    method,
    headers: { Authorization: "Bearer " + token, Version: GHL_VERSION, "Content-Type": "application/json", Accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(GHL_TIMEOUT_MS),
  });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) {
    const err = new Error("GHL " + method + " " + path.split("?")[0].replace(/[0-9a-zA-Z]{20,}/g, ":id") + " failed with " + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function buildPhoneDemoGhlNote(c) {
  const phone = c.callerNumber ? prettyPhone(c.callerNumber) : "not captured";
  return [
    "Voice AI demo call — (808) 707-7638",
    "Caller phone: " + phone,
    "Duration: " + (c.duration || "-"),
    "Time: " + (c.started || "unknown time"),
    c.conversationId ? "Conversation ID: " + c.conversationId : null,
    "",
    "Summary:",
    redactUnsupported(c.summary) || "-",
  ].filter((l) => l !== null).join("\n");
}

async function findContactIdByPhone(token, phone) {
  const q = new URLSearchParams({ locationId: GHL_LOCATION_ID, number: phone });
  try {
    const found = await ghl("GET", "/contacts/search/duplicate?" + q.toString(), token);
    const id = found && found.contact && found.contact.id;
    return id || null;
  } catch (_) {
    // No match, or lookup unavailable: fall through to upsert, which finds or creates by phone.
    return null;
  }
}

// Always resolves. Returns a short status string for the webhook JSON.
export async function logPhoneDemoCallToGhl(c) {
  try {
    const token = ghlToken();
    if (!token) {
      console.error("Phone demo GHL log skipped: GHL token is not set");
      return "skipped_token_missing";
    }
    const phone = toE164(c && c.callerNumber);
    if (!phone) {
      console.log("Phone demo GHL log skipped: caller phone not captured");
      return "skipped_no_phone";
    }

    let contactId = await findContactIdByPhone(token, phone);
    let created = false;
    if (!contactId) {
      const up = await ghl("POST", "/contacts/upsert", token, { locationId: GHL_LOCATION_ID, phone });
      contactId = up && up.contact && up.contact.id;
      created = Boolean(up && up.new);
      if (!contactId) throw new Error("GHL upsert returned no contact id");
    }

    await ghl("POST", "/contacts/" + contactId + "/tags", token, { tags: [VOICE_AI_TESTED_TAG] });

    let already = false;
    if (c.conversationId) {
      try {
        const existing = await ghl("GET", "/contacts/" + contactId + "/notes", token);
        already = ((existing && existing.notes) || []).some((n) => String(n.body || "").includes(c.conversationId));
      } catch (_) {}
    }
    if (!already) await ghl("POST", "/contacts/" + contactId + "/notes", token, { body: buildPhoneDemoGhlNote(c) });

    return already ? "note_exists" : created ? "created" : "logged";
  } catch (e) {
    console.error("Phone demo GHL log failed: " + String(e && e.message ? e.message : "error"));
    return "failed";
  }
}

// Always resolves, so ElevenLabs does not retry or disable the webhook.
export async function handlePhoneDemoCall(data) {
  let c;
  try {
    c = buildPhoneDemoCall(data);
  } catch (_) {
    console.error("Phone demo Slack summary failed");
    return { ok: true, agent: "phone_demo", slack: "failed" };
  }
  const test = /^test[_-]/i.test(c.conversationId);
  const scorecard = safeScorecard(data);
  const useBot = slackBotConfigured();
  // Without a bot token the incoming webhook cannot upload files, so say so in the summary itself.
  const recordingNote = useBot ? "" : audioFailureNote("slack_bot_token_missing");
  const text = buildPhoneDemoSlack(c, { test, scorecard, recordingNote });

  let slack = "failed";
  let threadTs = null;
  let viaBot = false;
  if (useBot) {
    const posted = await postSummaryWithBot(text);
    if (posted.status === "sent") { slack = "sent"; threadTs = posted.ts; viaBot = true; }
  }
  if (slack !== "sent") slack = await postToSlack(text); // existing incoming webhook (also the fallback)

  let audio = "skipped";
  if (slack === "sent" && useBot) {
    const business = redactUnsupported(c.business || "");
    const r = await attachRecording({ conversationId: c.conversationId, label: business, threadTs: viaBot ? threadTs : null, budgetMs: AUDIO_BUDGET_MS });
    audio = r.audio;
    if (r.audio !== "uploaded") {
      const note = audioFailureNote(r.reason);
      if (viaBot) await postNoteWithBot(note, { threadTs });
      else await postToSlack(note);
    }
  }

  // Slack is already posted (or attempted). GHL logging cannot undo or block that.
  const ghlStatus = await logPhoneDemoCallToGhl(c);
  return { ok: true, agent: "phone_demo", slack, audio, ghl: ghlStatus };
}
