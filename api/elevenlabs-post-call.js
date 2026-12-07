// ElevenLabs post-call webhook for two agents:
// - Mikey, the 808 business-line receptionist. Logs the call on the 808 GoHighLevel
//   contact (upsert, tag, note). Does not start workflows or send texts or emails.
// - Caddie, Devin Atkins' personal-line assistant. Slack only. Never written to the
//   808 GoHighLevel account.
//
// Env var names (values live only in the host, never in this file):
// ELEVENLABS_WEBHOOK_SECRET, ELEVENLABS_MIKEY_AGENT_ID, ELEVENLABS_PERSONAL_AGENT_ID,
// GHL_PRIVATE_TOKEN, GHL_LOCATION_ID, SLACK_808_CALLS_WEBHOOK_URL, SLACK_PERSONAL_CALLS_WEBHOOK_URL.

import crypto from "node:crypto";

const GHL_BASE = "https://services.leadconnectorhq.com";
const GHL_VERSION = "2021-07-28";
const DEFAULT_LOCATION_ID = "fuWhnQxnkjsbQF5Sx2Ip"; // The 808 AI Group sub-account only
export const DEFAULT_MIKEY_AGENT_ID = "agent_6801m8vqmwdef34babdp536hd9na";
const CALL_TAG = "ai-receptionist-call";
const SOURCE = "the808aigroup.com AI receptionist (Mikey)";
const MAX_SKEW_SECS = 30 * 60;
const MAX_TRANSCRIPT_CHARS = 25000;
const SLACK_TRANSCRIPT_CHARS = 3000;
const SLACK_TIMEOUT_MS = 5000;

export const config = { api: { bodyParser: false } };

const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").slice(0, max) : "");

function toE164(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return "+1" + digits;
  if (digits.length === 11 && digits.startsWith("1")) return "+" + digits;
  return null;
}

async function readRaw(req) {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
  return Buffer.concat(chunks).toString("utf8");
}

// ElevenLabs-Signature: t=<unix secs>,v0=<hex hmac_sha256(secret, "<t>.<raw body>")>
export function verifySignature(header, raw, secret, nowSecs = Math.floor(Date.now() / 1000)) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(String(header).split(",").map((p) => { const i = p.indexOf("="); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }));
  const t = Number(parts.t);
  const sig = parts.v0;
  if (!t || !sig) return false;
  if (Math.abs(nowSecs - t) > MAX_SKEW_SECS) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function safeLog(message) {
  return String(message || "unknown error")
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .slice(0, 400);
}

async function ghl(method, path, token, body) {
  const res = await fetch(GHL_BASE + path, {
    method,
    headers: { Authorization: "Bearer " + token, Version: GHL_VERSION, "Content-Type": "application/json", Accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) {
    const err = new Error("GHL " + method + " " + path.replace(/[0-9a-zA-Z]{20,}/g, ":id") + " failed with " + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

function dcResults(analysis) {
  return (analysis && analysis.data_collection_results) || {};
}

function dcEntry(analysis, ...keys) {
  const r = dcResults(analysis);
  for (const k of keys) {
    const entry = r[k];
    if (!entry || typeof entry !== "object") continue;
    const v = entry.value;
    if (v !== undefined && v !== null && v !== "") return entry;
  }
  return null;
}

function dc(analysis, ...keys) {
  const entry = dcEntry(analysis, ...keys);
  return entry ? entry.value : null;
}

function hst(unixSecs) {
  if (!unixSecs) return "unknown time";
  return new Date(unixSecs * 1000).toLocaleString("en-US", { timeZone: "Pacific/Honolulu", dateStyle: "medium", timeStyle: "short" }) + " HST";
}

function formatDuration(secs) {
  const s = Math.max(0, Math.round(Number(secs) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m === 0) return s + "s";
  return m + "m " + r + "s";
}

function envId(name) {
  const value = clean(process.env[name] || "", 120);
  return value;
}

export function routeAgent(agentId) {
  const mikeyId = envId("ELEVENLABS_MIKEY_AGENT_ID") || DEFAULT_MIKEY_AGENT_ID;
  const personalId = envId("ELEVENLABS_PERSONAL_AGENT_ID");
  if (agentId && agentId === mikeyId) {
    return { key: "mikey", name: "Mikey", line: "808 business line", ghl: true, slackEnv: "SLACK_808_CALLS_WEBHOOK_URL" };
  }
  if (personalId && agentId && agentId === personalId && agentId !== mikeyId) {
    return { key: "caddie", name: "Caddie", line: "personal line", ghl: false, slackEnv: "SLACK_PERSONAL_CALLS_WEBHOOK_URL" };
  }
  return null;
}

// Missing lead_brand falls back to 808 (this handler is the 808 line, and older calls
// have no brand field). Only an explicit real_estate value changes GHL behaviour.
export function normalizeBrand(raw) {
  if (raw == null || raw === "") return null;
  const s = String(raw).trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (s === "808") return "808";
  if (s === "real_estate") return "real_estate";
  if (s === "unknown") return "unknown";
  return "unknown";
}

export function brandFlag(brand) {
  if (brand === "real_estate") return "Brand: REAL ESTATE, not an 808 lead";
  if (brand === "unknown") return "Brand: unknown";
  return "Brand: 808";
}

function presentVerdict(raw) {
  const s = clean(String(raw ?? ""), 300);
  if (!s) return "";
  const key = s.toLowerCase().replace(/[\s-]+/g, "_");
  const labels = {
    real: "Real lead",
    real_lead: "Real lead",
    yes: "Real lead",
    qualified: "Real lead",
    true: "Real lead",
    not_real: "Not a real lead",
    not_a_lead: "Not a real lead",
    not_real_lead: "Not a real lead",
    not_a_real_lead: "Not a real lead",
    no: "Not a real lead",
    false: "Not a real lead",
    spam: "Not a real lead",
    unknown: "Unknown",
  };
  if (labels[key]) return labels[key];
  if (/^[a-z0-9_]+$/.test(key) && key.length < 48) {
    const words = key.replace(/_/g, " ");
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  return s;
}

function parsedJson(value) {
  if (value && typeof value === "object") return value;
  if (typeof value !== "string") return null;
  const s = value.trim();
  if (!s.startsWith("{") && !s.startsWith("[")) return null;
  try { return JSON.parse(s); } catch (_) { return null; }
}

function leadFrom(entry) {
  if (!entry) return { verdict: "", reason: "" };
  const rationale = clean(String(entry.rationale || ""), 600);
  const value = entry.value;
  if (typeof value === "boolean") {
    return { verdict: value ? "Real lead" : "Not a real lead", reason: rationale };
  }
  const obj = parsedJson(value);
  if (Array.isArray(obj)) {
    return { verdict: presentVerdict(obj.map((x) => (typeof x === "string" ? x : "")).filter(Boolean).join(", ")), reason: rationale };
  }
  if (obj && typeof obj === "object") {
    const verdict = presentVerdict(obj.verdict ?? obj.quality ?? obj.label ?? obj.result ?? obj.lead ?? "");
    const reason = clean(String(obj.reason ?? obj.rationale ?? obj.why ?? ""), 600) || rationale;
    return { verdict, reason };
  }
  const text = clean(String(value ?? ""), 600);
  const split = text.match(/^([^—–:\n]{1,80})\s*[—–:]\s*(.+)$/s);
  if (split && /lead|real|qualif|yes|no|spam|unknown/i.test(split[1])) {
    return { verdict: presentVerdict(split[1]), reason: clean(split[2], 600) || rationale };
  }
  return { verdict: presentVerdict(text), reason: rationale };
}

function scriptFixesFrom(value) {
  if (value == null || value === "") return [];
  const parsed = parsedJson(value);
  let items;
  if (Array.isArray(value)) items = value;
  else if (Array.isArray(parsed)) items = parsed;
  else if (parsed && Array.isArray(parsed.fixes)) items = parsed.fixes;
  else if (parsed && Array.isArray(parsed.items)) items = parsed.items;
  else if (typeof value === "string") items = value.split(/\n+/);
  else if (parsed && typeof parsed === "object") items = Object.values(parsed);
  else items = [value];

  const fixes = [];
  for (const item of items) {
    let text = "";
    if (typeof item === "string") text = item;
    else if (item && typeof item === "object") text = item.text || item.fix || item.value || "";
    else if (item != null) text = String(item);
    text = clean(text, 500).replace(/^\s*(?:\d+[\).\]]|[-*•])\s*/, "").trim();
    if (!text) continue;
    fixes.push(text);
    if (fixes.length === 3) break;
  }
  return fixes;
}

function callerNumber(metadata) {
  const pc = (metadata && metadata.phone_call) || {};
  return clean(String(pc.external_number || pc.from_number || pc.caller_id || pc.from || ""), 40);
}

export function buildCall(data, agent) {
  const who = agent || { key: "mikey", name: "Mikey", line: "808 business line", ghl: true };
  const a = data.analysis || {};
  const m = data.metadata || {};
  const name = clean(String(dc(a, "lead_name", "caller_name") || ""), 120);
  const [firstName, ...rest] = name.split(/\s+/).filter(Boolean);
  const emailRaw = clean(String(dc(a, "email", "caller_email") || ""), 200).toLowerCase();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : "";
  const callerId = callerNumber(m);
  const collectedPhone = toE164(dc(a, "phone", "caller_phone"));
  const phone = collectedPhone || toE164(callerId);
  const yesNo = (v) => (v === true || v === "true" ? "yes" : v === false || v === "false" ? "no" : "unknown");
  const brand = normalizeBrand(dc(a, "lead_brand"));
  const lead = leadFrom(dcEntry(a, "lead_quality"));
  const transcript = (data.transcript || [])
    .filter((t) => t && clean(t.message || "", 4000))
    .map((t) => `[${Math.round(t.time_in_call_secs || 0)}s] ${t.role === "agent" ? who.name : "Caller"}: ${clean(t.message, 4000)}`)
    .join("\n");
  return {
    agentKey: who.key,
    agentName: who.name,
    line: who.line,
    ghl: who.ghl !== false,
    conversationId: clean(data.conversation_id || "", 80),
    name,
    firstName: firstName || "",
    lastName: rest.join(" "),
    email,
    phone,
    phoneIsCallerId: !collectedPhone && Boolean(phone),
    callerId,
    business: clean(String(dc(a, "business_name") || ""), 160),
    need: clean(String(dc(a, "caller_need", "interest") || ""), 600),
    callbackTime: clean(String(dc(a, "callback_time") || ""), 200),
    wantsTransfer: yesNo(dc(a, "wants_transfer")),
    booked: yesNo(dc(a, "booked")),
    title: clean(a.call_summary_title || "", 200),
    summary: clean(a.transcript_summary || "", 4000),
    started: hst(m.start_time_unix_secs),
    duration: m.call_duration_secs || 0,
    brand,
    brandLine: brandFlag(brand),
    realEstate: brand === "real_estate",
    leadVerdict: lead.verdict,
    leadReason: lead.reason,
    scriptFixes: scriptFixesFrom(dc(a, "script_fixes")),
    transcript: transcript.length > MAX_TRANSCRIPT_CHARS ? transcript.slice(0, MAX_TRANSCRIPT_CHARS) + "\n...(cut; full transcript in ElevenLabs)" : transcript,
  };
}

export function buildNote(c) {
  const lines = [
    c.brandLine,
    `AI receptionist call (Mikey) - ${c.started}, ${c.duration}s`,
    c.title ? `Title: ${c.title}` : null,
    `Recording and full call: https://elevenlabs.io/app/agents/history/${c.conversationId}`,
    `Conversation ID: ${c.conversationId}`,
    "",
    `Business: ${c.business || "-"}`,
    `Need: ${c.need || "-"}`,
    `Callback time: ${c.callbackTime || "-"}`,
    `Asked for a person / transfer: ${c.wantsTransfer}`,
    `Booked: ${c.booked}`,
  ];
  if (c.leadVerdict || c.leadReason) {
    lines.push(`Lead: ${c.leadVerdict || "-"}`);
    if (c.leadReason) lines.push(`Lead reason: ${c.leadReason}`);
  }
  if (c.scriptFixes && c.scriptFixes.length) {
    lines.push("", "Script fixes:");
    for (const fix of c.scriptFixes) lines.push("- " + fix);
  }
  lines.push("", "Summary:", c.summary || "-", "", "Transcript:", c.transcript || "-");
  return lines.filter((l) => l !== null).join("\n");
}

function slackEscape(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function slackTranscript(text) {
  const body = text || "";
  if (!body) return "-";
  if (body.length <= SLACK_TRANSCRIPT_CHARS) return slackEscape(body);
  let cut = body.slice(0, SLACK_TRANSCRIPT_CHARS);
  const nl = cut.lastIndexOf("\n");
  if (nl > SLACK_TRANSCRIPT_CHARS - 400) cut = cut.slice(0, nl);
  return slackEscape(cut) + "\n(transcript truncated; the full transcript is in ElevenLabs)";
}

export function buildSlackMessage(c) {
  const phoneLine = c.phone
    ? (c.phoneIsCallerId ? "*Caller ID:* " : "*Phone:* ") + slackEscape(c.phone)
    : c.callerId
      ? "*Caller ID:* " + slackEscape(c.callerId)
      : "*Phone:* none captured";
  const lines = [
    `*${c.agentName} — ${c.line}*`,
    `${c.started} · ${formatDuration(c.duration)}`,
    c.ghl ? c.brandLine : null,
    "",
    "*Caller:* " + slackEscape(c.name || "Unknown caller"),
    phoneLine,
    "*Business:* " + slackEscape(c.business || "-"),
  ];
  if (c.leadVerdict || c.leadReason) {
    lines.push("", "*Lead:* " + slackEscape(c.leadVerdict || "Collected"));
    if (c.leadReason) lines.push("*Why:* " + slackEscape(c.leadReason));
  }
  lines.push("", "*Summary:*", slackEscape(c.summary || "-"));
  if (c.scriptFixes && c.scriptFixes.length) {
    lines.push("", "*Script fixes:*");
    c.scriptFixes.forEach((fix, i) => lines.push(`${i + 1}. ${slackEscape(fix)}`));
  }
  const link = `https://elevenlabs.io/app/agents/history/${encodeURIComponent(c.conversationId)}`;
  lines.push("", `<${link}|Recording and transcript>`, "", "*Transcript:*", slackTranscript(c.transcript));
  return lines.filter((l) => l !== null).join("\n");
}

async function notifySlack(webhookUrl, text) {
  const url = typeof webhookUrl === "string" ? webhookUrl.trim() : "";
  if (!url) return "skipped";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(SLACK_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error("Slack notification failed with status " + res.status);
      return "failed";
    }
    return "sent";
  } catch (e) {
    const cause = e && e.cause && e.cause.message;
    console.error("Slack notification failed: " + safeLog([e && e.message, cause].filter(Boolean).join(" ")));
    return "failed";
  }
}

async function sendCallSlack(agent, call) {
  try {
    return await notifySlack(process.env[agent.slackEnv], buildSlackMessage(call));
  } catch (e) {
    console.error("Slack notification failed: " + safeLog(e && e.message));
    return "failed";
  }
}

async function logToGhl(c, token, locationId) {
  const body = { locationId };
  if (!c.realEstate) body.source = SOURCE;
  if (c.firstName) body.firstName = c.firstName;
  if (c.lastName) body.lastName = c.lastName;
  if (c.email) body.email = c.email;
  if (c.phone) body.phone = c.phone;
  if (c.business) body.companyName = c.business;
  const up = await ghl("POST", "/contacts/upsert", token, body);
  const contactId = up && up.contact && up.contact.id;
  if (!contactId) throw new Error("GHL upsert returned no contact id");

  if (!c.realEstate) {
    await ghl("POST", `/contacts/${contactId}/tags`, token, { tags: [CALL_TAG] });
  }

  let already = false;
  try {
    const existing = await ghl("GET", `/contacts/${contactId}/notes`, token);
    already = ((existing && existing.notes) || []).some((n) => String(n.body || "").includes(c.conversationId));
  } catch (_) {}
  if (!already) await ghl("POST", `/contacts/${contactId}/notes`, token, { body: buildNote(c) });
  return already ? "exists" : "created";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  const secret = process.env.ELEVENLABS_WEBHOOK_SECRET;
  if (!secret) {
    console.error("ELEVENLABS_WEBHOOK_SECRET is not set");
    return res.status(503).json({ ok: false, error: "not_configured" });
  }

  const raw = await readRaw(req);
  if (!verifySignature(req.headers["elevenlabs-signature"], raw, secret)) {
    return res.status(401).json({ ok: false, error: "bad_signature" });
  }

  let evt;
  try { evt = JSON.parse(raw); } catch (_) { return res.status(400).json({ ok: false, error: "bad_json" }); }
  if (!evt || evt.type !== "post_call_transcription" || !evt.data) {
    return res.status(200).json({ ok: true, skipped: "event_type" });
  }

  const agent = routeAgent(evt.data.agent_id);
  if (!agent) return res.status(200).json({ ok: true, skipped: "other_agent" });

  const call = buildCall(evt.data, agent);

  if (!agent.ghl) {
    const slack = await sendCallSlack(agent, call);
    return res.status(200).json({ ok: true, agent: agent.key, slack });
  }

  if (!call.email && !call.phone) {
    console.log("call " + call.conversationId + ": no phone or email collected, not sent to GHL");
    const slack = await sendCallSlack(agent, call);
    return res.status(200).json({ ok: true, skipped: "no_contact_details", slack });
  }

  const token = process.env.GHL_PRIVATE_TOKEN;
  if (!token) {
    console.error("GHL_PRIVATE_TOKEN is not set");
    return res.status(503).json({ ok: false, error: "not_configured" });
  }
  const locationId = process.env.GHL_LOCATION_ID || DEFAULT_LOCATION_ID;

  try {
    const note = await logToGhl(call, token, locationId);
    const slack = await sendCallSlack(agent, call);
    return res.status(200).json({ ok: true, agent: agent.key, note, slack });
  } catch (e) {
    console.error(safeLog(e && e.message));
    return res.status(502).json({ ok: false, error: "upstream" });
  }
}
