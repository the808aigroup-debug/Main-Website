import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import handler from "../api/elevenlabs-post-call.js";
import { isPhoneDemoAgent, buildPhoneDemoCall, buildPhoneDemoSlack, PHONE_DEMO_AGENT_ID } from "../api/_phone_demo.js";
import { isCaddieAgent } from "../api/_caddie.js";

const SECRET = "test-secret";
function signedReq(payload) {
  const raw = JSON.stringify(payload);
  const ts = Math.floor(Date.now() / 1000);
  const v0 = crypto.createHmac("sha256", SECRET).update(ts + "." + raw).digest("hex");
  const req = Readable.from([Buffer.from(raw)]);
  req.method = "POST";
  req.headers = { "elevenlabs-signature": "t=" + ts + ",v0=" + v0 };
  return req;
}
function mockRes() {
  const res = { statusCode: 0, body: null, headers: {} };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}
const demoData = (over = {}) => ({
  agent_id: PHONE_DEMO_AGENT_ID,
  conversation_id: "conv_demo1",
  metadata: { start_time_unix_secs: 1797559200, call_duration_secs: 142, phone_call: { external_number: "+18085550142" } },
  analysis: {
    transcript_summary: "Plumbing owner tried the demo.",
    data_collection_results: {
      caller_name: { value: "Kai" }, business_name: { value: "Kai's Plumbing" }, industry: { value: "plumbing" },
      island: { value: "Maui" }, callback_number: { value: "808-555-0142" }, missed_calls_estimate: { value: "about 8" },
      interest_level: { value: "high" }, next_step: { value: "setup call requested" }, call_summary: { value: "Wants a setup call." },
    },
  },
  ...over,
});

test("phone demo agent id is recognized and is not treated as Caddie", () => {
  assert.equal(isPhoneDemoAgent(PHONE_DEMO_AGENT_ID), true);
  assert.equal(isPhoneDemoAgent("agent_7101m99efvw2fswsyn8h8bz6dhc5"), false);
  assert.equal(isCaddieAgent(PHONE_DEMO_AGENT_ID), false);
});

test("phone demo call posts a structured Slack summary, then logs the caller in GoHighLevel", async () => {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  process.env.GHL_PRIVATE_TOKEN = "unused";
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = "https://slack.example.invalid/hook";
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    calls.push({ url: u, method: (opts && opts.method) || "GET", body: opts && opts.body });
    if (u.includes("/contacts/search/duplicate")) return { ok: true, status: 200, json: async () => ({ contact: { id: "contact_existing" } }) };
    if (u.includes("/notes") && ((opts && opts.method) || "GET") === "GET") return { ok: true, status: 200, json: async () => ({ notes: [] }) };
    return { ok: true, status: 200, json: async () => ({}) };
  };
  try {
    const res = mockRes();
    await handler(signedReq({ type: "post_call_transcription", data: demoData() }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true); assert.equal(res.body.agent, "phone_demo"); assert.equal(res.body.slack, "sent");
    assert.equal(res.body.ghl, "logged");
    assert.equal(calls[0].url, "https://slack.example.invalid/hook");
    const text = JSON.parse(calls[0].body).text;
    for (const s of ["808 Agency Phone Demo", "Kai's Plumbing", "plumbing", "Maui", "808-555-0142", "about 8", "setup call requested"]) assert.ok(text.includes(s), s);
    const slackAt = calls.findIndex((c) => c.url.includes("slack.example.invalid"));
    const ghlAt = calls.findIndex((c) => c.url.includes("leadconnectorhq"));
    assert.ok(slackAt === 0 && ghlAt > slackAt, "Slack posts before GoHighLevel");
    assert.ok(calls.some((c) => c.url.includes("/contacts/search/duplicate") && c.url.includes("fuWhnQxnkjsbQF5Sx2Ip") && c.url.includes("18085550142")));
    const tag = calls.find((c) => c.url.endsWith("/contacts/contact_existing/tags"));
    assert.deepEqual(JSON.parse(tag.body).tags, ["voice-ai-tested"]);
    const note = calls.find((c) => c.url.endsWith("/contacts/contact_existing/notes") && c.method === "POST");
    const noteBody = JSON.parse(note.body).body;
    for (const s of ["Caller phone: 808-555-0142", "Duration: 2m 22s", "HST", "Wants a setup call.", "conv_demo1"]) assert.ok(noteBody.includes(s), s);
    assert.ok(!calls.some((c) => c.url.includes("/contacts/upsert")));
  } finally { globalThis.fetch = orig; delete process.env.GHL_PRIVATE_TOKEN; }
});

test("phone demo creates the GoHighLevel contact when the phone is not found", async () => {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  process.env.GHL_PRIVATE_TOKEN = "unused";
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = "https://slack.example.invalid/hook";
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    calls.push({ url: u, method: (opts && opts.method) || "GET", body: opts && opts.body });
    if (u.includes("/contacts/search/duplicate")) return { ok: true, status: 200, json: async () => ({}) };
    if (u.includes("/contacts/upsert")) return { ok: true, status: 200, json: async () => ({ new: true, contact: { id: "contact_new" } }) };
    if (u.includes("/notes") && ((opts && opts.method) || "GET") === "GET") return { ok: true, status: 200, json: async () => ({ notes: [] }) };
    return { ok: true, status: 200, json: async () => ({}) };
  };
  try {
    const res = mockRes();
    await handler(signedReq({ type: "post_call_transcription", data: demoData() }), res);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.ghl, "created");
    const up = calls.find((c) => c.url.includes("/contacts/upsert"));
    assert.deepEqual(JSON.parse(up.body), { locationId: "fuWhnQxnkjsbQF5Sx2Ip", phone: "+18085550142" });
    assert.ok(calls.some((c) => c.url.endsWith("/contacts/contact_new/tags")));
  } finally { globalThis.fetch = orig; delete process.env.GHL_PRIVATE_TOKEN; }
});

test("missing GHL token still posts Slack and does not call GoHighLevel", async () => {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  delete process.env.GHL_PRIVATE_TOKEN;
  delete process.env.GHL_PIT_TOKEN;
  delete process.env.GHL_API_KEY;
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = "https://slack.example.invalid/hook";
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts) => { calls.push({ url: String(url), body: opts && opts.body }); return { ok: true, status: 200, json: async () => ({}) }; };
  try {
    const res = mockRes();
    await handler(signedReq({ type: "post_call_transcription", data: demoData() }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.ghl, "skipped_token_missing");
    assert.equal(calls.length, 1);
    assert.ok(!calls.some((c) => c.url.includes("leadconnectorhq")));
  } finally { globalThis.fetch = orig; }
});

test("GoHighLevel error does not block the Slack post", async () => {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  process.env.GHL_PRIVATE_TOKEN = "unused";
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = "https://slack.example.invalid/hook";
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    calls.push({ url: u });
    if (u.includes("leadconnectorhq")) return { ok: false, status: 500, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({}) };
  };
  try {
    const res = mockRes();
    await handler(signedReq({ type: "post_call_transcription", data: demoData() }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.ghl, "failed");
    assert.equal(calls[0].url, "https://slack.example.invalid/hook");
  } finally { globalThis.fetch = orig; delete process.env.GHL_PRIVATE_TOKEN; }
});

test("unsupported industry is shown generically in Slack", () => {
  const d = demoData();
  d.analysis.data_collection_results.industry = { value: "HVAC" };
  const text = buildPhoneDemoSlack(buildPhoneDemoCall(d));
  assert.ok(!/hvac/i.test(text));
  assert.ok(text.includes("local service business"));
});

test("Caddie still routes to its own Slack summary (unchanged)", async () => {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = "https://slack.example.invalid/hook";
  const orig = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({}) });
  try {
    const res = mockRes();
    await handler(signedReq({ type: "post_call_transcription", data: { agent_id: "agent_7101m99efvw2fswsyn8h8bz6dhc5", conversation_id: "conv_c1", analysis: {}, metadata: {} } }), res);
    assert.equal(res.body.agent, "caddie");
  } finally { globalThis.fetch = orig; }
});

test("other unknown agents are still skipped", async () => {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  const res = mockRes();
  await handler(signedReq({ type: "post_call_transcription", data: { agent_id: "agent_3001m9ztxg7pf9vvrp6chcvzj8w7", conversation_id: "conv_w1" } }), res);
  assert.deepEqual(res.body, { ok: true, skipped: "other_agent" });
});
