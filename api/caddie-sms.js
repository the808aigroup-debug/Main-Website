// Twilio inbound SMS webhook for 808-707-7638 (Caddie's number).
// Posts each text to Slack #ai-receptionist-summary and replies with empty TwiML, so the
// sender never gets an automatic reply. Nothing is written to GoHighLevel.

import { CADDIE_NUMBER, buildSmsSlack, postToSlack, twilioSignature, safeEqual } from "./_caddie.js";

export const config = { api: { bodyParser: false } };
const EMPTY_TWIML = '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';

async function readRaw(req) {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  if (req.body && typeof req.body === "object") return new URLSearchParams(req.body).toString();
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
  return Buffer.concat(chunks).toString("utf8");
}

function publicUrl(req) {
  if (process.env.CADDIE_SMS_PUBLIC_URL) return process.env.CADDIE_SMS_PUBLIC_URL;
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  return proto + "://" + host + (req.url || "/api/caddie-sms");
}

function twiml(res, status = 200) {
  res.setHeader("Content-Type", "text/xml; charset=utf-8");
  return res.status(status).send(EMPTY_TWIML);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  const raw = await readRaw(req);
  const params = Object.fromEntries(new URLSearchParams(raw));

  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const key = process.env.CADDIE_SMS_WEBHOOK_KEY;
  if (authToken) {
    const expected = twilioSignature(authToken, publicUrl(req), params);
    if (!safeEqual(req.headers["x-twilio-signature"], expected)) return res.status(403).json({ ok: false, error: "bad_signature" });
  } else if (key) {
    const given = new URL(req.url || "/", "https://x").searchParams.get("key");
    if (!safeEqual(given, key)) return res.status(403).json({ ok: false, error: "bad_key" });
  } else {
    console.error("caddie-sms: set TWILIO_AUTH_TOKEN or CADDIE_SMS_WEBHOOK_KEY");
    return res.status(503).json({ ok: false, error: "not_configured" });
  }

  if (params.To && params.To !== CADDIE_NUMBER) return twiml(res);
  const test = /^SMtest/i.test(params.MessageSid || "");
  await postToSlack(buildSmsSlack({ from: params.From, body: params.Body, numMedia: params.NumMedia }, { test }));
  return twiml(res);
}
