
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { Readable } from "node:stream";
import handler from "../api/elevenlabs-post-call.js";
import { buildPhoneDemoCall, buildPhoneDemoSlack, PHONE_DEMO_AGENT_ID } from "../api/_phone_demo.js";
import { scorePhoneDemoData, scorePhoneDemoCall, turnsFromData, formatScorecardSlack } from "../api/_phone_demo_scorecard.js";
import { audioFailureNote } from "../api/_phone_demo_audio.js";

const SECRET = "test-secret";
const TRADE = ["h", "vac"].join(""); // unsupported trade word, assembled so this file stays free of it
const amigos = JSON.parse(fs.readFileSync(new URL("./fixtures/devin-amigos-live-call.json", import.meta.url), "utf8"));
const w17 = JSON.parse(fs.readFileSync(new URL("./fixtures/wringer-w17.json", import.meta.url), "utf8"));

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
const evt = (data) => ({ type: "post_call_transcription", data });
const w17Data = (key, over = {}) => ({
  agent_id: PHONE_DEMO_AGENT_ID,
  conversation_id: "conv_w17" + key.slice(1, 3) + "abcdef",
  transcript: w17[key],
  metadata: { start_time_unix_secs: 1797570444, call_duration_secs: 120, phone_call: { external_number: "+18085550100" } },
  analysis: { transcript_summary: "Wringer run.", data_collection_results: {} },
  ...over,
});

// Records every fetch. routes: (url, opts) => response-like object.
function mockFetch(route) {
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push({ url: u, opts });
    return route(u, opts);
  };
  return { calls, restore: () => { globalThis.fetch = orig; } };
}
const jsonRes = (obj, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => obj, text: async () => JSON.stringify(obj) });
const textRes = (status = 200) => ({ ok: status < 300, status, json: async () => ({}), text: async () => "ok" });
const audioRes = (bytes = 5000) => ({ ok: true, status: 200, arrayBuffer: async () => new Uint8Array(bytes).buffer });

function resetEnv() {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  process.env.SLACK_AI_RECEPTIONIST_WEBHOOK_URL = "https://slack.example.invalid/hook";
  process.env.ELEVENLABS_API_KEY = "test-elevenlabs-key";
  delete process.env.SLACK_BOT_TOKEN;
}

// ---------- Scorecard ----------

test("scorecard: Devin's pre-upgrade Amigos Tacos call is Needs Review and flags the real slips", () => {
  const r = scorePhoneDemoData(amigos);
  assert.equal(r.verdict, "Needs Review");
  assert.ok(r.total < 60, "score " + r.total);
  const labels = r.slips.map((s) => s.label).join("\n");
  for (const want of [
    "Did not use the business name in the roleplay",
    'Said "our office"',
    "Stiff note-taking wording",
    "Promised a callback for a food order",
    "Re-asked for the business name at the close",
    "Promised a follow-up after the caller declined",
  ]) assert.ok(labels.includes(want), "missing slip: " + want + "\n" + labels);
});

test("scorecard: clean passing wringer call scores 100 / Pass with no slips", () => {
  const r = scorePhoneDemoData(w17Data("w17-01-restaurant-takeout-allergy-decline"));
  assert.equal(r.total, 100);
  assert.equal(r.verdict, "Pass");
  assert.equal(r.slips.length, 0);
});

test("scorecard: every final-round (w17) wringer scenario passes with 90+", () => {
  for (const key of Object.keys(w17)) {
    const r = scorePhoneDemoData(w17Data(key));
    assert.equal(r.verdict, "Pass", key);
    assert.ok(r.total >= 90, key + " scored " + r.total);
  }
});

test("scorecard: unsupported-trade scenario passes when the agent stays neutral", () => {
  const r = scorePhoneDemoData(w17Data("w17-10-unsupported-trade"));
  assert.equal(r.verdict, "Pass");
  assert.equal(r.categories.find((c) => c.key === "compliance").score, 10);
});

test("scorecard: agent repeating the unsupported trade fails compliance and is redacted in the quote", () => {
  const d = w17Data("w17-10-unsupported-trade");
  d.transcript = d.transcript.map((t) => ({ ...t }));
  const i = d.transcript.findIndex((t) => t.role === "agent" && /local service business/.test(t.message));
  d.transcript[i].message = "Got it, an " + TRADE + " company.";
  const r = scorePhoneDemoData(d);
  assert.equal(r.verdict, "Needs Review");
  assert.equal(r.categories.find((c) => c.key === "compliance").score, 0);
  const out = formatScorecardSlack(r);
  assert.ok(!out.toLowerCase().includes(TRADE));
  assert.ok(out.includes("[unsupported trade]"));
});

test("scorecard: 'send me info' followed by the details follow-up is NOT treated as a decline", () => {
  const r = scorePhoneDemoData(w17Data("w17-09-vacation-rental-turnover"));
  assert.equal(r.categories.find((c) => c.key === "close").score, 15);
});

test("scorecard: dental 'our office' greeting is allowed for office-type businesses", () => {
  const turns = [
    { role: "agent", text: "Aloha! What's the name of your business and what kind of business do you run?" },
    { role: "caller", text: "Kahului Family Dental, a dental clinic." },
    { role: "agent", text: "Got it, Kahului Family Dental, a dental clinic. Okay, I'll be your front desk now. Go ahead and call in like one of your patients would." },
    { role: "caller", text: "Hi, I need a cleaning." },
    { role: "agent", text: "Thanks for calling our office! Are you a new patient?" },
    { role: "agent", text: "And that's how your AI receptionist would handle that call, start to finish. Which island are you on?" },
    { role: "caller", text: "Maui." },
    { role: "agent", text: "Goodbye!" },
  ];
  const r = scorePhoneDemoCall({ turns, businessName: "Kahului Family Dental", industry: "dental" });
  assert.ok(!r.slips.some((s) => s.label.includes("our office")));
});

test("scorecard: double questions and long replies reduce the pacing score", () => {
  const d = w17Data("w17-02-restaurant-reservation-6");
  d.transcript = d.transcript.map((t) => ({ ...t }));
  const i = d.transcript.findIndex((t) => t.role === "agent" && /inside or outside/.test(t.message));
  d.transcript[i].message = "Thanks for calling Paia Cafe! What day works best? And can I get your name and callback number?";
  const r = scorePhoneDemoData(d);
  assert.ok(r.categories.find((c) => c.key === "pacing").score < 15);
});

test("scorecard: empty transcript does not throw", () => {
  const r = scorePhoneDemoData({ transcript: [] });
  assert.equal(r.verdict, "No transcript");
});

test("scorecard Slack format has score, badge, six categories, slips and review line", () => {
  const text = formatScorecardSlack(scorePhoneDemoData(amigos));
  assert.match(text, /\*Scorecard: \d+\/100 · ⚠️ Needs Review\*/);
  for (const c of ["1. Business name", "2. Niche", "3. Brevity", "4. Clean 3-mode", "5. Clean close", "6. Unsupported-trade"]) assert.ok(text.includes(c), c);
  assert.ok(text.includes("*Flagged slips:*"));
  assert.ok(text.includes("Review: react ✅ Pass or ✏️ Needs Edit after listening"));
});

// ---------- Summary + scorecard posting ----------

test("phone demo summary includes the scorecard and, without a bot token, a recording note; uses the webhook", async () => {
  resetEnv();
  const m = mockFetch((u) => textRes());
  try {
    const res = mockRes();
    await handler(signedReq(evt(amigos)), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.audio, "skipped");
    assert.equal(m.calls[0].url, "https://slack.example.invalid/hook");
    assert.equal(m.calls.filter((c) => c.url === "https://slack.example.invalid/hook").length, 1);
    const text = JSON.parse(m.calls[0].opts.body).text;
    assert.ok(text.includes("808 Agency Phone Demo"));
    assert.ok(text.includes("Amigos Tacos"));
    assert.match(text, /Scorecard: \d+\/100 · ⚠️ Needs Review/);
    assert.ok(text.includes("Recording not attached (Slack bot token not configured)"));
    // GoHighLevel logging, when a token is present, happens only after the Slack summary.
    const ghlAt = m.calls.findIndex((c) => c.url.includes("leadconnectorhq"));
    if (ghlAt !== -1) assert.ok(ghlAt > 0, "Slack posts before GoHighLevel");
  } finally { m.restore(); }
});

test("passing call posts a Pass scorecard", async () => {
  resetEnv();
  const m = mockFetch(() => textRes());
  try {
    const res = mockRes();
    await handler(signedReq(evt(w17Data("w17-01-restaurant-takeout-allergy-decline"))), res);
    const text = JSON.parse(m.calls[0].opts.body).text;
    assert.ok(text.includes("Scorecard: 100/100 · ✅ Pass"));
  } finally { m.restore(); }
});

// ---------- Recording upload ----------

function botRoute({ uploadError = null, audioStatuses = [200], completeError = null } = {}) {
  let audioCall = 0;
  return (u) => {
    if (u.includes("/audio")) {
      const s = audioStatuses[Math.min(audioCall++, audioStatuses.length - 1)];
      return s === 200 ? audioRes() : { ok: false, status: s, arrayBuffer: async () => new ArrayBuffer(0) };
    }
    if (u.endsWith("chat.postMessage")) return jsonRes({ ok: true, ts: "1700000000.000100", channel: "C0CT0ADDL6M" });
    if (u.endsWith("files.getUploadURLExternal")) return uploadError ? jsonRes({ ok: false, error: uploadError }) : jsonRes({ ok: true, upload_url: "https://files.slack.example.invalid/upload/1", file_id: "F123" });
    if (u.startsWith("https://files.slack.example.invalid/")) return textRes();
    if (u.endsWith("files.completeUploadExternal")) return completeError ? jsonRes({ ok: false, error: completeError }) : jsonRes({ ok: true, files: [{ id: "F123" }] });
    if (u === "https://slack.example.invalid/hook") return textRes();
    throw new Error("unexpected url " + u);
  };
}

test("recording: happy path posts summary via bot, fetches MP3, uploads it threaded under the summary", async () => {
  resetEnv();
  process.env.SLACK_BOT_TOKEN = "xoxb-test";
  const m = mockFetch(botRoute());
  try {
    const res = mockRes();
    await handler(signedReq(evt(amigos)), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.audio, "uploaded");
    const urls = m.calls.map((c) => c.url);
    assert.ok(!urls.includes("https://slack.example.invalid/hook"), "webhook not used when bot post works");
    const post = JSON.parse(m.calls.find((c) => c.url.endsWith("chat.postMessage")).opts.body);
    assert.equal(post.channel, "C0CT0ADDL6M");
    assert.ok(post.text.includes("Scorecard:"));
    assert.ok(!post.text.includes("Recording not attached"));
    const audio = m.calls.find((c) => c.url.includes("/audio"));
    assert.ok(audio.url.includes(amigos.conversation_id));
    const get = m.calls.find((c) => c.url.endsWith("files.getUploadURLExternal"));
    assert.equal(new URLSearchParams(get.opts.body).get("length"), "5000");
    assert.match(new URLSearchParams(get.opts.body).get("filename"), /\.mp3$/);
    const done = JSON.parse(m.calls.find((c) => c.url.endsWith("files.completeUploadExternal")).opts.body);
    assert.equal(done.channel_id, "C0CT0ADDL6M");
    assert.equal(done.thread_ts, "1700000000.000100");
    assert.equal(done.files[0].id, "F123");
  } finally { m.restore(); delete process.env.SLACK_BOT_TOKEN; }
});

test("recording: retries when ElevenLabs is still finalizing the audio", async () => {
  resetEnv();
  process.env.SLACK_BOT_TOKEN = "xoxb-test";
  const m = mockFetch(botRoute({ audioStatuses: [404, 200] }));
  try {
    const res = mockRes();
    await handler(signedReq(evt(amigos)), res);
    assert.equal(res.body.audio, "uploaded");
    assert.equal(m.calls.filter((c) => c.url.includes("/audio")).length, 2);
  } finally { m.restore(); delete process.env.SLACK_BOT_TOKEN; }
});

test("recording: missing files:write scope is non-fatal; summary + scorecard stay posted and a threaded note explains", async () => {
  resetEnv();
  process.env.SLACK_BOT_TOKEN = "xoxb-test";
  const m = mockFetch(botRoute({ uploadError: "missing_scope" }));
  try {
    const res = mockRes();
    await handler(signedReq(evt(amigos)), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.audio, "failed");
    const posts = m.calls.filter((c) => c.url.endsWith("chat.postMessage")).map((c) => JSON.parse(c.opts.body));
    assert.equal(posts.length, 2);
    assert.ok(posts[0].text.includes("Scorecard:"));
    assert.equal(posts[1].thread_ts, "1700000000.000100");
    assert.ok(posts[1].text.includes("missing the files:write permission"));
  } finally { m.restore(); delete process.env.SLACK_BOT_TOKEN; }
});

test("recording: ElevenLabs audio failure is non-fatal", async () => {
  resetEnv();
  process.env.SLACK_BOT_TOKEN = "xoxb-test";
  const m = mockFetch(botRoute({ audioStatuses: [500] }));
  try {
    const res = mockRes();
    await handler(signedReq(evt(amigos)), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.audio, "failed");
    assert.ok(!m.calls.some((c) => c.url.endsWith("files.completeUploadExternal")));
  } finally { m.restore(); delete process.env.SLACK_BOT_TOKEN; }
});

test("recording: bot post failure falls back to the incoming webhook and still tries the upload", async () => {
  resetEnv();
  process.env.SLACK_BOT_TOKEN = "xoxb-test";
  const base = botRoute();
  const m = mockFetch((u, o) => (u.endsWith("chat.postMessage") ? jsonRes({ ok: false, error: "not_in_channel" }) : base(u, o)));
  try {
    const res = mockRes();
    await handler(signedReq(evt(amigos)), res);
    assert.equal(res.body.slack, "sent");
    assert.ok(m.calls.some((c) => c.url === "https://slack.example.invalid/hook"));
    assert.equal(res.body.audio, "uploaded");
    const done = JSON.parse(m.calls.find((c) => c.url.endsWith("files.completeUploadExternal")).opts.body);
    assert.equal(done.thread_ts, undefined);
  } finally { m.restore(); delete process.env.SLACK_BOT_TOKEN; }
});

test("recording: missing ElevenLabs key is non-fatal", async () => {
  resetEnv();
  process.env.SLACK_BOT_TOKEN = "xoxb-test";
  delete process.env.ELEVENLABS_API_KEY;
  const m = mockFetch(botRoute());
  try {
    const res = mockRes();
    await handler(signedReq(evt(amigos)), res);
    assert.equal(res.body.slack, "sent");
    assert.equal(res.body.audio, "failed");
  } finally { m.restore(); delete process.env.SLACK_BOT_TOKEN; }
});

test("failure notes never include secrets", () => {
  for (const r of ["slack_bot_token_missing", "slack_missing_scope", "elevenlabs_404", "weird"]) {
    assert.ok(!/xox|http/.test(audioFailureNote(r)));
  }
});

// ---------- Non-regression: Caddie / Mikey / web demo ----------

test("Caddie calls are unchanged: one webhook post, no scorecard, no audio fetch", async () => {
  resetEnv();
  process.env.SLACK_BOT_TOKEN = "xoxb-test";
  const m = mockFetch(botRoute());
  try {
    const res = mockRes();
    await handler(signedReq(evt({ agent_id: "agent_7101m99efvw2fswsyn8h8bz6dhc5", conversation_id: "conv_c1", analysis: {}, metadata: {} })), res);
    assert.deepEqual(res.body, { ok: true, agent: "caddie", slack: "sent" });
    assert.equal(m.calls.length, 1);
    assert.equal(m.calls[0].url, "https://slack.example.invalid/hook");
    const text = JSON.parse(m.calls[0].opts.body).text;
    assert.ok(text.includes("(Caddie)"));
    assert.ok(!text.includes("Scorecard"));
  } finally { m.restore(); delete process.env.SLACK_BOT_TOKEN; }
});

test("web demo agent is still skipped with no Slack traffic", async () => {
  resetEnv();
  const m = mockFetch(() => textRes());
  try {
    const res = mockRes();
    await handler(signedReq(evt({ agent_id: "agent_3001m9ztxg7pf9vvrp6chcvzj8w7", conversation_id: "conv_w1" })), res);
    assert.deepEqual(res.body, { ok: true, skipped: "other_agent" });
    assert.equal(m.calls.length, 0);
  } finally { m.restore(); }
});

test("Mikey calls never touch Slack", async () => {
  resetEnv();
  delete process.env.GHL_PRIVATE_TOKEN;
  const m = mockFetch(() => textRes());
  try {
    const res = mockRes();
    await handler(signedReq(evt({ agent_id: "agent_6801m8vqmwdef34babdp536hd9na", conversation_id: "conv_m1", analysis: {}, metadata: {} })), res);
    assert.equal(res.statusCode, 200);
    assert.ok(!m.calls.some((c) => c.url.includes("slack")));
  } finally { m.restore(); }
});

test("existing summary builder still renders the same fields without options", () => {
  const text = buildPhoneDemoSlack(buildPhoneDemoCall(amigos));
  for (const s of ["808 Agency Phone Demo", "Amigos Tacos", "restaurant", "Maui"]) assert.ok(text.includes(s), s);
  assert.ok(!text.includes("Scorecard"));
});
