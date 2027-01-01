import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import handler from "../api/vapi-post-call.js";
import {
  VAPI_ASSISTANT_ID,
  VAPI_SOURCE,
  buildVapiCall,
  buildVapiSlack,
  verifyVapiSecret,
} from "../api/_vapi_post_call.js";

const SLACK = "https://slack.example.invalid/hook";
const sample = JSON.parse(fs.readFileSync(new URL("./fixtures/vapi-end-of-call-report.json", import.meta.url), "utf8"));

function mockRes() {
  const res = { statusCode: 0, body: null, headers: {} };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}

function req(body, headers = {}) {
  return { method: "POST", body, headers };
}

function mockSlack() {
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    calls.push({ url: String(url), method: (opts && opts.method) || "GET", body: opts && opts.body });
    return { ok: true, status: 200, json: async () => ({}) };
  };
  return {
    calls,
    restore() { globalThis.fetch = orig; },
  };
}

test("sample end-of-call-report posts a Slack summary matching the existing format", async () => {
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = SLACK;
  delete process.env.VAPI_WEBHOOK_SECRET;
  const m = mockSlack();
  try {
    const res = mockRes();
    await handler(req(sample), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true, agent: "vapi_phone_demo", slack: "sent" });
    assert.equal(m.calls.length, 1);
    assert.equal(m.calls[0].url, SLACK);
    const payload = JSON.parse(m.calls[0].body);
    assert.equal(payload.unfurl_links, false);
    const text = payload.text;
    for (const s of [
      "New call to 808-707-7638 (" + VAPI_SOURCE + ")",
      "Vapi - 808 Live Phone Demo",
      "HST",
      "2m 22s",
      "808-555-0142",
      "customer-ended-call",
      "Caller asked about an AI receptionist for a Maui restaurant",
      "https://storage.vapi.ai/example-recording-presigned.wav",
      "call_sample_vapi_001",
    ]) assert.ok(text.includes(s), s);
    assert.ok(!text.includes("Fallback summary that should not win"));
    assert.match(text, /Jan 1, 2027/);
  } finally {
    m.restore();
  }
});

test("message.summary is used when analysis.summary is missing", () => {
  const msg = structuredClone(sample.message);
  delete msg.analysis.summary;
  const c = buildVapiCall(msg);
  assert.equal(c.summary, "Fallback summary that should not win when analysis.summary is present.");
  assert.match(buildVapiSlack(c), /Fallback summary/);
});

test("other Vapi message types are ignored with 200 and never post to Slack", async () => {
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = SLACK;
  delete process.env.VAPI_WEBHOOK_SECRET;
  const m = mockSlack();
  try {
    const res = mockRes();
    await handler(req({ message: { type: "status-update", status: "ended" } }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true, skipped: "message_type" });
    assert.equal(m.calls.length, 0);
  } finally {
    m.restore();
  }
});

test("GET is rejected", async () => {
  const res = mockRes();
  await handler({ method: "GET", headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "POST");
});

test("unset VAPI_WEBHOOK_SECRET accepts the request", async () => {
  delete process.env.VAPI_WEBHOOK_SECRET;
  assert.equal(verifyVapiSecret(""), true);
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = SLACK;
  const m = mockSlack();
  try {
    const res = mockRes();
    await handler(req(sample), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "sent");
  } finally {
    m.restore();
  }
});

test("configured VAPI_WEBHOOK_SECRET requires a matching X-Vapi-Secret header", async () => {
  process.env.VAPI_WEBHOOK_SECRET = "shared-secret";
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = SLACK;
  const m = mockSlack();
  try {
    let res = mockRes();
    await handler(req(sample, { "x-vapi-secret": "wrong" }), res);
    assert.equal(res.statusCode, 401);
    assert.equal(m.calls.length, 0);

    res = mockRes();
    await handler(req(sample), res);
    assert.equal(res.statusCode, 401);

    res = mockRes();
    await handler(req(sample, { "X-Vapi-Secret": "shared-secret" }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "sent");
    assert.equal(m.calls.length, 1);
  } finally {
    m.restore();
    delete process.env.VAPI_WEBHOOK_SECRET;
  }
});

test("missing Slack webhook still returns 200", async () => {
  delete process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL;
  delete process.env.VAPI_WEBHOOK_SECRET;
  const m = mockSlack();
  try {
    const res = mockRes();
    await handler(req(sample), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "not_configured");
    assert.equal(m.calls.length, 0);
  } finally {
    m.restore();
  }
});

test("a different assistant id is skipped", async () => {
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = SLACK;
  delete process.env.VAPI_WEBHOOK_SECRET;
  const other = structuredClone(sample);
  other.message.assistant.id = "00000000-0000-4000-8000-000000000099";
  other.message.call.assistantId = other.message.assistant.id;
  const m = mockSlack();
  try {
    const res = mockRes();
    await handler(req(other), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true, skipped: "other_assistant" });
    assert.equal(m.calls.length, 0);
  } finally {
    m.restore();
  }
});

test("bad JSON is rejected", async () => {
  delete process.env.VAPI_WEBHOOK_SECRET;
  const res = mockRes();
  await handler(req("{not json"), res);
  assert.equal(res.statusCode, 400);
});

test("assistant id constant matches the live Vapi assistant", () => {
  assert.equal(VAPI_ASSISTANT_ID, "10725f4d-b1c8-42ab-8d80-83123acbdce2");
});
