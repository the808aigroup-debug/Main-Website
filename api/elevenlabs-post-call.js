// ElevenLabs post-call webhook for Mikey, the 808 AI Group website receptionist.
// Every finished call: verify the HMAC signature, then in the 808 AI GoHighLevel sub-account
// upsert the contact, add the tag "ai-receptionist-call", and save a note with the summary,
// the transcript, and a link to the recording in ElevenLabs.
// It does NOT start workflows, send texts, or send emails.
// Secrets live only in Vercel env vars: ELEVENLABS_WEBHOOK_SECRET and GHL_PRIVATE_TOKEN.

import crypto from "node:crypto";
import { isCaddieAgent, handleCaddieCall } from "./_caddie.js";
import { isPhoneDemoAgent, handlePhoneDemoCall } from "./_phone_demo.js";

const GHL_BASE = "https://services.leadconnectorhq.com";
const GHL_VERSION = "2021-07-28";
const DEFAULT_LOCATION_ID = "fuWhnQxnkjsbQF5Sx2Ip"; // The 808 AI Group sub-account only
const MIKEY_AGENT_ID = "agent_6801m8vqmwdef34babdp536hd9na";
const CALL_TAG = "ai-receptionist-call";
const SOURCE = "the808aigroup.com AI receptionist (Mikey)";
const MAX_SKEW_SECS = 30 * 60;
const MAX_TRANSCRIPT_CHARS = 25000;

export const config = { api: { bodyParser: false }, maxDuration: 60 };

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

function dc(analysis, ...keys) {
  const r = (analysis && analysis.data_collection_results) || {};
  for (const k of keys) {
    const v = r[k] && r[k].value;
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return null;
}

function hst(unixSecs) {
  if (!unixSecs) return "unknown time";
  return new Date(unixSecs * 1000).toLocaleString("en-US", { timeZone: "Pacific/Honolulu", dateStyle: "medium", timeStyle: "short" }) + " HST";
}

export function buildCall(data) {
  const a = data.analysis || {};
  const m = data.metadata || {};
  const name = clean(String(dc(a, "lead_name", "caller_name") || ""), 120);
  const [firstName, ...rest] = name.split(/\s+/).filter(Boolean);
  const emailRaw = clean(String(dc(a, "email", "caller_email") || ""), 200).toLowerCase();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : "";
  const phone = toE164(dc(a, "phone", "caller_phone")) || toE164(m.phone_call && (m.phone_call.external_number || m.phone_call.from_number));
  const yesNo = (v) => (v === true || v === "true" ? "yes" : v === false || v === "false" ? "no" : "unknown");
  const transcript = (data.transcript || [])
    .filter((t) => t && clean(t.message || "", 4000))
    .map((t) => `[${Math.round(t.time_in_call_secs || 0)}s] ${t.role === "agent" ? "Mikey" : "Caller"}: ${clean(t.message, 4000)}`)
    .join("\n");
  return {
    conversationId: clean(data.conversation_id || "", 80),
    firstName: firstName || "",
    lastName: rest.join(" "),
    email,
    phone,
    business: clean(String(dc(a, "business_name") || ""), 160),
    need: clean(String(dc(a, "caller_need", "interest") || ""), 600),
    callbackTime: clean(String(dc(a, "callback_time") || ""), 200),
    wantsTransfer: yesNo(dc(a, "wants_transfer")),
    booked: yesNo(dc(a, "booked")),
    title: clean(a.call_summary_title || "", 200),
    summary: clean(a.transcript_summary || "", 4000),
    started: hst(m.start_time_unix_secs),
    duration: m.call_duration_secs || 0,
    transcript: transcript.length > MAX_TRANSCRIPT_CHARS ? transcript.slice(0, MAX_TRANSCRIPT_CHARS) + "\n...(cut; full transcript in ElevenLabs)" : transcript,
  };
}

export function buildNote(c) {
  return [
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
    "",
    "Summary:",
    c.summary || "-",
    "",
    "Transcript:",
    c.transcript || "-",
  ].filter((l) => l !== null).join("\n");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  const secret = process.env.ELEVENLABS_WEBHOOK_SECRET;
  const token = process.env.GHL_PRIVATE_TOKEN;
  if (!secret) { console.error("ELEVENLABS_WEBHOOK_SECRET is not set"); return res.status(503).json({ ok: false, error: "not_configured" }); }

  const raw = await readRaw(req);
  if (!verifySignature(req.headers["elevenlabs-signature"], raw, secret)) {
    return res.status(401).json({ ok: false, error: "bad_signature" });
  }

  let evt;
  try { evt = JSON.parse(raw); } catch (_) { return res.status(400).json({ ok: false, error: "bad_json" }); }
  if (!evt || evt.type !== "post_call_transcription" || !evt.data) {
    return res.status(200).json({ ok: true, skipped: "event_type" });
  }
  // Caddie (personal line): Slack summary only, never GoHighLevel. Mikey below is unchanged.
  if (isCaddieAgent(evt.data.agent_id)) return res.status(200).json(await handleCaddieCall(evt.data));
  // 808 Agency Phone Demo (ad callers on 808-707-7638): Slack summary, then a non-blocking GoHighLevel call log.
  if (isPhoneDemoAgent(evt.data.agent_id)) return res.status(200).json(await handlePhoneDemoCall(evt.data));
  if (evt.data.agent_id !== MIKEY_AGENT_ID) return res.status(200).json({ ok: true, skipped: "other_agent" });

  const c = buildCall(evt.data);
  if (!c.email && !c.phone) {
    console.log("call " + c.conversationId + ": no phone or email collected, not sent to GHL");
    return res.status(200).json({ ok: true, skipped: "no_contact_details" });
  }
  if (!token) { console.error("GHL_PRIVATE_TOKEN is not set"); return res.status(503).json({ ok: false, error: "not_configured" }); }
  const locationId = process.env.GHL_LOCATION_ID || DEFAULT_LOCATION_ID;

  try {
    // 1. Create or update the contact (tags are added separately so existing tags are kept).
    const body = { locationId, source: SOURCE };
    if (c.firstName) body.firstName = c.firstName;
    if (c.lastName) body.lastName = c.lastName;
    if (c.email) body.email = c.email;
    if (c.phone) body.phone = c.phone;
    if (c.business) body.companyName = c.business;
    const up = await ghl("POST", "/contacts/upsert", token, body);
    const contactId = up && up.contact && up.contact.id;
    if (!contactId) throw new Error("GHL upsert returned no contact id");

    // 2. Tag.
    await ghl("POST", `/contacts/${contactId}/tags`, token, { tags: [CALL_TAG] });

    // 3. Note, once per conversation (ElevenLabs may retry a delivery).
    let already = false;
    try {
      const existing = await ghl("GET", `/contacts/${contactId}/notes`, token);
      already = ((existing && existing.notes) || []).some((n) => String(n.body || "").includes(c.conversationId));
    } catch (_) {}
    if (!already) await ghl("POST", `/contacts/${contactId}/notes`, token, { body: buildNote(c) });

    return res.status(200).json({ ok: true, note: already ? "exists" : "created" });
  } catch (e) {
    console.error(String(e && e.message));
    return res.status(502).json({ ok: false, error: "upstream" });
  }
}
