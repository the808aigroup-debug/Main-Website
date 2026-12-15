import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import postCall from "../api/elevenlabs-post-call.js";
import sms from "../api/caddie-sms.js";
import { buildCaddieCall, buildCaddieSlack, twilioSignature } from "../api/_caddie.js";

const SECRET = "test-secret";
const SLACK = "https://slack.example.test/hook";
let calls;

beforeEach(() => {
  calls = [];
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  process.env.GHL_PRIVATE_TOKEN = "fake-ghl";
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = SLACK;
  delete process.env.ELEVENLABS_PERSONAL_AGENT_ID;
  delete process.env.TWILIO_AUTH_TOKEN;
  delete process.env.CADDIE_SMS_WEBHOOK_KEY;
  delete process.env.CADDIE_SMS_PUBLIC_URL;
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url: String(url), method: opts.method, body: opts.body });
    let data = {};
    if (String(url).includes("/contacts/upsert")) data = { contact: { id: "c1" } };
    if (String(url).includes("/notes") && opts.method === "GET") data = { notes: [] };
    return new Response(JSON.stringify(data), { status: 200, headers: { "content-type": "application/json" } });
  };
});

function mockRes() {
  return {
    statusCode: 0, headers: {}, payload: undefined,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(c) { this.statusCode = c; return this; },
    json(o) { this.payload = o; return this; },
    send(s) { this.payload = s; return this; },
  };
}

function signedReq(evt) {
  const raw = JSON.stringify(evt);
  const t = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac("sha256", SECRET).update(t + "." + raw).digest("hex");
  return { method: "POST", body: raw, headers: { "elevenlabs-signature": "t=" + t + ",v0=" + sig } };
}

const evt = (agent_id, extra = {}) => ({
  type: "post_call_transcription",
  data: {
    agent_id, conversation_id: "conv_fake_1",
    metadata: { start_time_unix_secs: 1797370200, call_duration_secs: 95, phone_call: { external_number: "+15555550123" } },
    analysis: { transcript_summary: "Fake caller asked Devin to call back about a listing.", data_collection_results: extra },
    transcript: [{ role: "user", message: "hi", time_in_call_secs: 1 }],
  },
});

test("Caddie call posts one clean Slack summary and never touches GHL", async () => {
  const res = mockRes();
  await postCall(signedReq(evt("agent_7101m99efvw2fswsyn8h8bz6dhc5", {
    caller_name: { value: "Fake Person" }, message_summary: { value: "Wants a callback about a condo." },
    callback_number: { value: "555-555-0199" }, urgent: { value: false },
  })), res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.payload, { ok: true, agent: "caddie", slack: "sent" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, SLACK);
  const text = JSON.parse(calls[0].body).text;
  assert.match(text, /New call to 808-707-7638/);
  assert.match(text, /Fake Person/);
  assert.match(text, /555-555-0123/);
  assert.match(text, /Callback needed:\* Yes/);
  assert.match(text, /HST/);
  assert.match(text, /1m 35s/);
  assert.match(text, /elevenlabs.io\/app\/agents\/history\/conv_fake_1/);
  assert.ok(!calls.some((c) => c.url.includes("leadconnectorhq")));
});

test("Caddie still returns 200 when Slack is not configured", async () => {
  delete process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL;
  const res = mockRes();
  await postCall(signedReq(evt("agent_7101m99efvw2fswsyn8h8bz6dhc5")), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.slack, "not_configured");
  assert.equal(calls.length, 0);
});

test("Mikey call behaves as before: GHL upsert, tag, note, no Slack", async () => {
  const res = mockRes();
  await postCall(signedReq(evt("agent_6801m8vqmwdef34babdp536hd9na", { caller_name: { value: "Fake Lead" } })), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.ok, true);
  assert.ok(calls.some((c) => c.url.endsWith("/contacts/upsert")));
  assert.ok(calls.some((c) => c.url.endsWith("/contacts/c1/tags")));
  assert.ok(!calls.some((c) => c.url === SLACK));
});

test("Mikey test agent and unknown agents are still skipped", async () => {
  const res = mockRes();
  await postCall(signedReq(evt("agent_3101m97mpzp1e66txvqy35tdxv5j")), res);
  assert.deepEqual(res.payload, { ok: true, skipped: "other_agent" });
  assert.equal(calls.length, 0);
});

test("Bad signature is still rejected", async () => {
  const req = signedReq(evt("agent_7101m99efvw2fswsyn8h8bz6dhc5"));
  req.headers["elevenlabs-signature"] = "t=1,v0=bad";
  const res = mockRes();
  await postCall(req, res);
  assert.equal(res.statusCode, 401);
  assert.equal(calls.length, 0);
});

test("Callback falls back to Not stated", () => {
  const c = buildCaddieCall(evt("x").data);
  assert.equal(c.callback, "Not stated");
  assert.match(buildCaddieSlack(c, { test: true }), /^\*TEST - /);
});

function smsReq(params, headers = {}, url = "/api/caddie-sms") {
  return { method: "POST", url, body: new URLSearchParams(params).toString(), headers: { host: "www.the808aigroup.com", "x-forwarded-proto": "https", ...headers } };
}
const smsParams = { From: "+15555550123", To: "+18087077638", Body: "Fake text <hi>", MessageSid: "SM123", NumMedia: "0" };

test("SMS with a valid Twilio signature posts to Slack and replies with empty TwiML", async () => {
  process.env.TWILIO_AUTH_TOKEN = "fake-twilio";
  const sig = twilioSignature("fake-twilio", "https://www.the808aigroup.com/api/caddie-sms", smsParams);
  const res = mockRes();
  await sms(smsReq(smsParams, { "x-twilio-signature": sig }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.payload, '<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
  assert.equal(calls.length, 1);
  const text = JSON.parse(calls[0].body).text;
  assert.match(text, /New text to 808-707-7638\* from 555-555-0123/);
  assert.match(text, /Fake text &lt;hi&gt;/);
});

test("SMS with a bad signature is rejected", async () => {
  process.env.TWILIO_AUTH_TOKEN = "fake-twilio";
  const res = mockRes();
  await sms(smsReq(smsParams, { "x-twilio-signature": "nope" }), res);
  assert.equal(res.statusCode, 403);
  assert.equal(calls.length, 0);
});

test("SMS key fallback works and wrong key is rejected", async () => {
  process.env.CADDIE_SMS_WEBHOOK_KEY = "k123";
  let res = mockRes();
  await sms(smsReq(smsParams, {}, "/api/caddie-sms?key=k123"), res);
  assert.equal(res.statusCode, 200);
  assert.equal(calls.length, 1);
  res = mockRes();
  await sms(smsReq(smsParams, {}, "/api/caddie-sms?key=wrong"), res);
  assert.equal(res.statusCode, 403);
});

test("SMS endpoint refuses when nothing is configured", async () => {
  const res = mockRes();
  await sms(smsReq(smsParams), res);
  assert.equal(res.statusCode, 503);
  assert.equal(calls.length, 0);
});
