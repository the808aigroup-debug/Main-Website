import assert from "node:assert/strict";
import crypto from "node:crypto";
import { afterEach, beforeEach, describe, it } from "node:test";
import handler, {
  DEFAULT_MIKEY_AGENT_ID,
  buildCall,
  buildNote,
  buildSlackMessage,
  routeAgent,
  verifySignature,
} from "./elevenlabs-post-call.js";

const SECRET = "test-webhook-secret";
const GHL_TOKEN = "ghl-private-token-do-not-log";
const SLACK_808 = "https://hooks.example.test/services/T000/B000/super-secret-808-hook";
const SLACK_PERSONAL = "https://hooks.example.test/services/T000/B000/super-secret-personal-hook";
const CADDIE_ID = "agent_caddie_personal_test";
const OTHER_ID = "agent_someone_else";
const START = Math.floor(Date.UTC(2026, 11, 8, 2, 30, 0) / 1000);
const ENV_KEYS = [
  "ELEVENLABS_WEBHOOK_SECRET",
  "ELEVENLABS_MIKEY_AGENT_ID",
  "ELEVENLABS_PERSONAL_AGENT_ID",
  "GHL_PRIVATE_TOKEN",
  "GHL_LOCATION_ID",
  "SLACK_808_CALLS_WEBHOOK_URL",
  "SLACK_PERSONAL_CALLS_WEBHOOK_URL",
];

let savedEnv;
let savedFetch;
let savedLog;
let savedError;
let logs;

beforeEach(() => {
  savedEnv = {};
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
  savedFetch = globalThis.fetch;
  logs = [];
  savedLog = console.log;
  savedError = console.error;
  console.log = (...args) => logs.push(args.join(" "));
  console.error = (...args) => logs.push(args.join(" "));
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
  globalThis.fetch = savedFetch;
  console.log = savedLog;
  console.error = savedError;
});

function sign(raw, secret = SECRET, t = Math.floor(Date.now() / 1000)) {
  const mac = crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  return { header: `t=${t},v0=${mac}`, t };
}

function http(status, data) {
  return { ok: status >= 200 && status < 300, status, json: async () => data };
}

function installFetch(impl) {
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    const entry = {
      url: String(url),
      method: opts.method || "GET",
      body: opts.body ? JSON.parse(opts.body) : null,
    };
    calls.push(entry);
    return impl(entry);
  };
  return calls;
}

function ghlOk(entry) {
  if (entry.url.includes("hooks.example.test")) return http(200, { ok: true });
  if (entry.url.endsWith("/contacts/upsert")) return http(200, { contact: { id: "contact123456789012345678" } });
  if (entry.method === "GET" && entry.url.includes("/notes")) return http(200, { notes: [] });
  if (entry.url.includes("/tags") || entry.url.includes("/notes")) return http(200, {});
  return http(404, { message: "unexpected" });
}

function baseEnv(extra = {}) {
  process.env.ELEVENLABS_WEBHOOK_SECRET = SECRET;
  process.env.GHL_PRIVATE_TOKEN = GHL_TOKEN;
  process.env.SLACK_808_CALLS_WEBHOOK_URL = SLACK_808;
  process.env.SLACK_PERSONAL_CALLS_WEBHOOK_URL = SLACK_PERSONAL;
  process.env.ELEVENLABS_PERSONAL_AGENT_ID = CADDIE_ID;
  Object.assign(process.env, extra);
}

function event(overrides = {}) {
  const analysis = overrides.analysis || {};
  const metadata = overrides.metadata || {};
  return {
    type: overrides.type || "post_call_transcription",
    data: {
      agent_id: overrides.agent_id || DEFAULT_MIKEY_AGENT_ID,
      conversation_id: overrides.conversation_id || "conv_test_1",
      transcript: overrides.transcript || [
        { role: "agent", message: "Aloha, this is Mikey.", time_in_call_secs: 1 },
        { role: "user", message: "Hi, I run Aloha Plumbing.", time_in_call_secs: 5 },
      ],
      metadata: {
        start_time_unix_secs: START,
        call_duration_secs: 192,
        phone_call: { external_number: "+18085550199", agent_number: "+18085551000" },
        ...metadata,
      },
      analysis: {
        call_summary_title: "Receptionist inquiry",
        transcript_summary: "Caller wants an AI receptionist for a plumbing company.",
        data_collection_results: {
          lead_name: { value: "Jane Doe" },
          phone: { value: "808-555-0199" },
          email: { value: "jane@aloha-plumbing.test" },
          business_name: { value: "Aloha Plumbing" },
          lead_brand: { value: "808" },
          lead_quality: { value: "real_lead", rationale: "Asked for pricing on an AI receptionist." },
          script_fixes: { value: ["Ask which island sooner", "Repeat the callback number"] },
          ...(overrides.results || {}),
        },
        ...strip(analysis),
      },
    },
  };
}

function strip(analysis) {
  const copy = { ...analysis };
  delete copy.data_collection_results;
  return copy;
}

function resCapture() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

async function post(payload, { header, raw } = {}) {
  const body = raw !== undefined ? raw : JSON.stringify(payload);
  const signature = header !== undefined ? header : sign(body).header;
  const res = resCapture();
  await handler({ method: "POST", headers: signature ? { "elevenlabs-signature": signature } : {}, body }, res);
  return res;
}

function ghlCalls(calls) {
  return calls.filter((c) => c.url.includes("leadconnectorhq.com"));
}

function slackCalls(calls) {
  return calls.filter((c) => c.url.includes("hooks.example.test"));
}

describe("verifySignature", () => {
  it("accepts a fresh HMAC and rejects a bad or stale one", () => {
    const raw = '{"ok":true}';
    const now = 1_700_000_000;
    const good = sign(raw, SECRET, now);
    assert.equal(verifySignature(good.header, raw, SECRET, now), true);
    assert.equal(verifySignature(good.header.replace(/v0=.*/, "v0=" + "ab".repeat(32)), raw, SECRET, now), false);
    assert.equal(verifySignature(good.header, raw + " ", SECRET, now), false);
    assert.equal(verifySignature("", raw, SECRET, now), false);
    assert.equal(verifySignature(good.header, raw, "", now), false);
    assert.equal(verifySignature(good.header, raw, SECRET, now + 31 * 60), false);
    assert.equal(verifySignature("t=nope,v0=abc", raw, SECRET, now), false);
  });
});

describe("routing", () => {
  it("defaults Mikey to the current agent id and ignores everyone else until the personal id is set", () => {
    assert.equal(routeAgent(DEFAULT_MIKEY_AGENT_ID).key, "mikey");
    assert.equal(routeAgent(CADDIE_ID), null);
    assert.equal(routeAgent(OTHER_ID), null);
    process.env.ELEVENLABS_MIKEY_AGENT_ID = "agent_mikey_override";
    process.env.ELEVENLABS_PERSONAL_AGENT_ID = CADDIE_ID;
    assert.equal(routeAgent("agent_mikey_override").key, "mikey");
    assert.equal(routeAgent(DEFAULT_MIKEY_AGENT_ID), null);
    assert.equal(routeAgent(CADDIE_ID).key, "caddie");
    assert.equal(routeAgent(CADDIE_ID).ghl, false);
  });
});

describe("handler", () => {
  it("rejects a bad signature before any upstream call", async () => {
    baseEnv();
    const calls = installFetch(() => { throw new Error("fetch should not run"); });
    const res = await post(event(), { header: "t=1,v0=deadbeef" });
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error, "bad_signature");
    assert.equal(calls.length, 0);
  });

  it("returns 503 when the webhook secret is missing", async () => {
    const calls = installFetch(ghlOk);
    const res = await post(event());
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.error, "not_configured");
    assert.equal(calls.length, 0);
    assert.equal(logs.some((line) => line.includes(SLACK_808) || line.includes(GHL_TOKEN)), false);
  });

  it("skips other agents and non-transcription events", async () => {
    baseEnv();
    const calls = installFetch(ghlOk);
    const other = await post(event({ agent_id: OTHER_ID }));
    assert.equal(other.statusCode, 200);
    assert.equal(other.body.skipped, "other_agent");
    const audio = await post(event({ type: "post_call_audio" }));
    assert.equal(audio.body.skipped, "event_type");
    assert.equal(calls.length, 0);
  });

  it("logs a Mikey call to GoHighLevel and Slack", async () => {
    baseEnv();
    const calls = installFetch(ghlOk);
    const res = await post(event());
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.agent, "mikey");
    assert.equal(res.body.note, "created");
    assert.equal(res.body.slack, "sent");

    const upsert = calls.find((c) => c.url.endsWith("/contacts/upsert"));
    assert.ok(upsert);
    assert.equal(upsert.body.phone, "+18085550199");
    assert.equal(upsert.body.email, "jane@aloha-plumbing.test");
    assert.equal(upsert.body.source, "the808aigroup.com AI receptionist (Mikey)");
    assert.equal(upsert.body.locationId, "fuWhnQxnkjsbQF5Sx2Ip");

    const tag = calls.find((c) => c.url.includes("/tags"));
    assert.deepEqual(tag.body, { tags: ["ai-receptionist-call"] });

    const note = calls.find((c) => c.method === "POST" && c.url.includes("/notes"));
    assert.ok(note.body.body.startsWith("Brand: 808\n"));
    assert.match(note.body.body, /Dec 7, 2026, 4:30 PM HST/);
    assert.match(note.body.body, /Lead: Real lead/);

    const slack = slackCalls(calls);
    assert.equal(slack.length, 1);
    assert.equal(slack[0].url, SLACK_808);
    const text = slack[0].body.text;
    assert.match(text, /^\*Mikey — 808 business line\*/);
    assert.match(text, /Brand: 808/);
    assert.match(text, /Dec 7, 2026, 4:30 PM HST · 3m 12s/);
    assert.match(text, /\*Caller:\* Jane Doe/);
    assert.match(text, /\*Phone:\* \+18085550199/);
    assert.match(text, /\*Business:\* Aloha Plumbing/);
    assert.match(text, /\*Lead:\* Real lead/);
    assert.match(text, /Asked for pricing on an AI receptionist/);
    assert.match(text, /1\. Ask which island sooner/);
    assert.match(text, /2\. Repeat the callback number/);
    assert.match(text, /<https:\/\/elevenlabs\.io\/app\/agents\/history\/conv_test_1\|Recording and transcript>/);
    assert.match(text, /\[1s\] Mikey: Aloha, this is Mikey\./);
    assert.equal(ghlCalls(calls).length > 0, true);
  });

  it("does not tag a real-estate caller or overwrite source", async () => {
    baseEnv();
    const calls = installFetch(ghlOk);
    const res = await post(event({ results: { lead_brand: { value: "real_estate" } } }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.note, "created");

    const upsert = calls.find((c) => c.url.endsWith("/contacts/upsert"));
    assert.equal(Object.hasOwn(upsert.body, "source"), false);
    assert.equal(upsert.body.firstName, "Jane");
    assert.equal(calls.some((c) => c.url.includes("/tags")), false);

    const note = calls.find((c) => c.method === "POST" && c.url.includes("/notes"));
    assert.ok(note.body.body.startsWith("Brand: REAL ESTATE, not an 808 lead\n"));
    assert.match(slackCalls(calls)[0].body.text, /Brand: REAL ESTATE, not an 808 lead/);
    assert.equal(slackCalls(calls)[0].url, SLACK_808);
  });

  it("keeps today's GoHighLevel behaviour when brand data is missing", async () => {
    baseEnv();
    const calls = installFetch(ghlOk);
    const payload = event();
    delete payload.data.analysis.data_collection_results.lead_brand;
    delete payload.data.analysis.data_collection_results.lead_quality;
    delete payload.data.analysis.data_collection_results.script_fixes;
    const res = await post(payload);
    assert.equal(res.statusCode, 200);
    const upsert = calls.find((c) => c.url.endsWith("/contacts/upsert"));
    assert.equal(upsert.body.source, "the808aigroup.com AI receptionist (Mikey)");
    assert.equal(calls.some((c) => c.url.includes("/tags")), true);
    const note = calls.find((c) => c.method === "POST" && c.url.includes("/notes"));
    assert.ok(note.body.body.startsWith("Brand: 808\n"));
    const text = slackCalls(calls)[0].body.text;
    assert.equal(text.includes("*Lead:*"), false);
    assert.equal(text.includes("*Script fixes:*"), false);
  });

  it("still notifies Slack when GoHighLevel is skipped for lack of contact details", async () => {
    baseEnv();
    const calls = installFetch(ghlOk);
    const res = await post(event({
      results: { phone: { value: "" }, email: { value: "" }, lead_name: { value: "" } },
      metadata: { phone_call: null },
    }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.skipped, "no_contact_details");
    assert.equal(res.body.slack, "sent");
    assert.equal(ghlCalls(calls).length, 0);
    assert.equal(slackCalls(calls).length, 1);
    assert.match(slackCalls(calls)[0].body.text, /\*Phone:\* none captured/);
  });

  it("uses caller ID from metadata when no number was collected", async () => {
    baseEnv();
    const calls = installFetch(ghlOk);
    const res = await post(event({
      results: { phone: { value: "" } },
      metadata: { phone_call: { external_number: "+18085550444" } },
    }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.note, "created");
    const upsert = calls.find((c) => c.url.endsWith("/contacts/upsert"));
    assert.equal(upsert.body.phone, "+18085550444");
    assert.match(slackCalls(calls)[0].body.text, /\*Caller ID:\* \+18085550444/);
  });

  it("sends only Slack for Caddie and never calls the 808 GoHighLevel account", async () => {
    baseEnv();
    delete process.env.GHL_PRIVATE_TOKEN;
    const calls = installFetch(ghlOk);
    const res = await post(event({
      agent_id: CADDIE_ID,
      conversation_id: "conv_caddie_1",
      results: { lead_brand: { value: "real_estate" }, phone: { value: "" }, email: { value: "" } },
      metadata: { phone_call: null },
    }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.agent, "caddie");
    assert.equal(res.body.slack, "sent");
    assert.equal(ghlCalls(calls).length, 0);
    assert.equal(slackCalls(calls).length, 1);
    assert.equal(slackCalls(calls)[0].url, SLACK_PERSONAL);
    const text = slackCalls(calls)[0].body.text;
    assert.match(text, /^\*Caddie — personal line\*/);
    assert.equal(text.includes("Brand:"), false);
    assert.match(text, /\[1s\] Caddie: Aloha, this is Mikey\./);
    assert.match(text, /history\/conv_caddie_1\|Recording and transcript>/);
    assert.equal(logs.some((line) => line.includes("super-secret") || line.includes(GHL_TOKEN)), false);
  });

  it("ignores the personal line when its agent id is not configured", async () => {
    baseEnv();
    delete process.env.ELEVENLABS_PERSONAL_AGENT_ID;
    const calls = installFetch(ghlOk);
    const res = await post(event({ agent_id: CADDIE_ID }));
    assert.equal(res.body.skipped, "other_agent");
    assert.equal(calls.length, 0);
  });

  it("skips Slack silently when the webhook env var is unset and still logs to GoHighLevel", async () => {
    baseEnv();
    delete process.env.SLACK_808_CALLS_WEBHOOK_URL;
    const calls = installFetch(ghlOk);
    const res = await post(event());
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.note, "created");
    assert.equal(res.body.slack, "skipped");
    assert.equal(slackCalls(calls).length, 0);
    assert.equal(calls.some((c) => c.url.includes("/tags")), true);
    assert.equal(logs.some((line) => /slack|hook/i.test(line)), false);
  });

  it("keeps the GoHighLevel result when Slack fails", async () => {
    baseEnv();
    const calls = installFetch((entry) => {
      if (entry.url === SLACK_808) return http(500, { error: "slack down " + SLACK_808 });
      return ghlOk(entry);
    });
    const res = await post(event());
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.note, "created");
    assert.equal(res.body.slack, "failed");
    assert.equal(calls.some((c) => c.url.endsWith("/contacts/upsert")), true);
    assert.equal(calls.some((c) => c.url.includes("/tags")), true);
    assert.equal(calls.some((c) => c.method === "POST" && c.url.includes("/notes")), true);
    assert.equal(logs.some((line) => line.includes("Slack notification failed with status 500")), true);
    assert.equal(logs.some((line) => line.includes("super-secret") || line.includes(SLACK_808) || line.includes(GHL_TOKEN)), false);
  });

  it("logs a Slack network error without the webhook URL and still returns 200", async () => {
    baseEnv();
    const calls = installFetch((entry) => {
      if (entry.url === SLACK_808) throw new Error("connect ECONNREFUSED " + SLACK_808);
      return ghlOk(entry);
    });
    const res = await post(event());
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.slack, "failed");
    assert.equal(res.body.note, "created");
    assert.equal(logs.some((line) => line.includes("super-secret") || line.includes("hooks.example.test") || line.includes(GHL_TOKEN)), false);
    assert.equal(calls.some((c) => c.url.endsWith("/contacts/upsert")), true);
  });

  it("does not notify Slack when GoHighLevel logging fails", async () => {
    baseEnv();
    const calls = installFetch((entry) => {
      if (entry.url.endsWith("/contacts/upsert")) return http(500, { message: "nope " + GHL_TOKEN });
      return ghlOk(entry);
    });
    const res = await post(event());
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.error, "upstream");
    assert.equal(slackCalls(calls).length, 0);
    assert.equal(logs.some((line) => line.includes(GHL_TOKEN) || line.includes(SLACK_808)), false);
  });

  it("returns 503 for a Mikey lead when the GoHighLevel token is missing", async () => {
    baseEnv();
    delete process.env.GHL_PRIVATE_TOKEN;
    const calls = installFetch(ghlOk);
    const res = await post(event());
    assert.equal(res.statusCode, 503);
    assert.equal(calls.length, 0);
  });

  it("shows at most three script fixes and truncates a long transcript in Slack", () => {
    const fixes = ["one", "two", "three", "four", "five"];
    const transcript = Array.from({ length: 80 }, (_, i) => ({
      role: i % 2 ? "user" : "agent",
      message: "word ".repeat(30) + i,
      time_in_call_secs: i,
    }));
    const call = buildCall({
      conversation_id: "conv_long",
      transcript,
      metadata: { start_time_unix_secs: START, call_duration_secs: 90 },
      analysis: {
        transcript_summary: "A long call.",
        data_collection_results: {
          lead_name: { value: "Jane Doe" },
          script_fixes: { value: fixes.join("\n") },
          lead_quality: { value: '{"verdict":"not_a_real_lead","reason":"Wrong number."}' },
        },
      },
    }, { key: "mikey", name: "Mikey", line: "808 business line", ghl: true });
    const text = buildSlackMessage(call);
    assert.match(text, /1\. one\n2\. two\n3\. three/);
    assert.equal(text.includes("4. four"), false);
    assert.match(text, /\*Lead:\* Not a real lead/);
    assert.match(text, /\*Why:\* Wrong number\./);
    assert.match(text, /transcript truncated; the full transcript is in ElevenLabs/);
    const transcriptAt = text.indexOf("*Transcript:*");
    const transcriptBody = text.slice(transcriptAt);
    assert.ok(transcriptBody.length < 3600);
    assert.ok(call.transcript.length > 3000);
  });
});

describe("buildNote", () => {
  it("puts an explicit unknown brand on the first line and still describes the call", () => {
    const call = buildCall({
      conversation_id: "conv_unknown",
      transcript: [],
      metadata: { start_time_unix_secs: START, call_duration_secs: 12 },
      analysis: { data_collection_results: { lead_brand: { value: "unknown" } } },
    });
    const note = buildNote(call);
    assert.ok(note.startsWith("Brand: unknown\n"));
    assert.equal(call.realEstate, false);
    assert.match(note, /AI receptionist call \(Mikey\)/);
  });
});
