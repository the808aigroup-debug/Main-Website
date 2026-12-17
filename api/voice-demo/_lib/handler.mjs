// 808 Voice Demo Module - POST /api/voice-demo/session (framework-agnostic Node handler).
// Secrets (ELEVENLABS_API_KEY, ELEVENLABS_DEMO_AGENT_ID) stay server-side. The client only ever gets a short-lived signed URL.
import { sanitizeBusinessName } from "./sanitize.mjs";
import CONFIG from "./industries.mjs";

var MAX_SECONDS = 180;
var COST_PER_MIN_USD = 0.0857; // ElevenLabs Agents $0.08/min (official pricing) + Grok 4.20 non-reasoning ~$0.0057/min (measured)
var mem = new Map(); // per-instance fallback counter store

function env(k, d) { var v = process.env[k]; return v === undefined || v === "" ? d : v; }
function today() { return new Date().toISOString().slice(0, 10); }

async function incr(key, ttlSec) {
  var url = env("UPSTASH_REDIS_REST_URL"), tok = env("UPSTASH_REDIS_REST_TOKEN");
  if (url && tok) {
    try {
      var r = await fetch(url + "/pipeline", { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" },
        body: JSON.stringify([["INCR", key], ["EXPIRE", key, String(ttlSec), "NX"]]) });
      var j = await r.json();
      if (Array.isArray(j) && j[0] && typeof j[0].result === "number") return { n: j[0].result, store: "upstash" };
    } catch (e) { /* fall through to memory */ }
  }
  var now = Date.now(), e = mem.get(key);
  if (!e || e.exp < now) e = { n: 0, exp: now + ttlSec * 1000 };
  e.n += 1; mem.set(key, e);
  return { n: e.n, store: "memory" };
}

export function publicIndustries() {
  return CONFIG.industries.filter(function (i) { return i.enabled; }).map(function (i) { return { slug: i.slug, label: i.label, regulated: !!i.regulated }; });
}

export function resolveSlug(s) {
  if (typeof s !== "string") return "";
  var a = CONFIG.aliases || {};
  return Object.prototype.hasOwnProperty.call(a, s) ? a[s] : s;
}

// v4.7.2: excluded industry text (HVAC). Word boundaries keep "AC" from matching words like "accounting" or "academy".
var EXCLUDED_INDUSTRY = /\bh\.?\s?v\.?\s?a\.?\s?c\b|\bair[\s-]*condition\w*|\bheating\b|\ba\s*\/\s*c\b|\bac\b|\bhvac\w*/i;
export function isExcludedIndustry(t) { return typeof t === "string" && EXCLUDED_INDUSTRY.test(t.normalize("NFKC")); }

export function buildDynamicVariables(ind, businessName, otherIndustry) {
  // v4 (2026-12-16): niche + business_name are the switch; per-niche content rides along so the one master agent adapts.
  var name = businessName || ind.fictional_business_name;
  var label = (ind.fallback && otherIndustry) ? otherIndustry : ind.label;
  function fill(t) { return String(t || "").split("{{business_name}}").join(name).split("{{industry}}").join(label); }
  var b = ind.bant || {};
  return {
    niche: ind.slug,
    industry: label,
    business_name: name,
    industry_greeting: fill(ind.greeting),
    industry_services: fill(ind.industry_services),
    industry_faqs: fill(ind.industry_faqs),
    industry_booking_scenario: fill(ind.industry_booking_scenario),
    industry_qualification_questions: fill(ind.industry_qualification_questions),
    industry_bant_questions: "Need: " + (b.need || "") + " | Timing: " + (b.timing || "") + " | Decision-maker: " + (b.authority || "") + " | Budget: " + (b.budget_soft || ""),
    industry_never_say: (ind.never_say || []).join("; "),
    fictional_business_details: fill(ind.fictional_details),
    primary_demo: ind.primary_demo || "",
    industry_guardrails: fill(ind.industry_guardrails),
    industry_urgent_script: ind.industry_urgent_script || "",
    demo_mode: CONFIG.demo_mode
  };
}

function send(res, code, obj, headers) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (headers) Object.keys(headers).forEach(function (k) { res.setHeader(k, headers[k]); });
  res.end(JSON.stringify(obj));
}

function originAllowed(req) {
  var allow = env("DEMO_ALLOWED_ORIGINS", "");
  if (!allow) return true; // preview default: same-origin fetch only; set this list before going live
  var o = req.headers.origin || "";
  return allow.split(",").map(function (s) { return s.trim(); }).some(function (a) { return a && (o === a || (a.indexOf("*.") === 0 && o.endsWith(a.slice(1)))); });
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch (e) { return null; } }
  return await new Promise(function (resolve) {
    var d = ""; req.on("data", function (c) { d += c; if (d.length > 4096) { d = ""; req.destroy(); } });
    req.on("end", function () { try { resolve(JSON.parse(d || "{}")); } catch (e) { resolve(null); } });
    req.on("error", function () { resolve(null); });
  });
}

export default async function handler(req, res) {
  if (req.method === "GET") return send(res, 200, { industries: publicIndustries(), aliases: CONFIG.aliases || {}, max_duration_seconds: MAX_SECONDS, live_available: env("DEMO_LIVE_ENABLED", "false") === "true" && !!env("ELEVENLABS_API_KEY") && !!env("ELEVENLABS_DEMO_AGENT_ID") });
  if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" }, { Allow: "GET, POST" });
  if (!originAllowed(req)) return send(res, 403, { error: "origin_not_allowed" });
  var body = await readBody(req);
  if (!body) return send(res, 400, { error: "invalid_json" });

  var ind = CONFIG.industries.find(function (i) { return i.enabled && i.slug === resolveSlug(body.industry); });
  // v4 fallback: any industry not in the library (or "other") uses the any-business entry with the visitor's industry text (sanitized).
  var other = "";
  if (!ind || ind.fallback) {
    var oi = sanitizeBusinessName(typeof body.industry_other === "string" ? body.industry_other : "");
    other = oi.rejected ? "" : (oi.value || "");
    // v4.7.2 (2026-12-16): 808 does not work with HVAC. Other-industry text naming HVAC / AC / heating / air conditioning is blanked,
    // so the fallback uses its generic label instead.
    if (other && isExcludedIndustry(other)) other = "";
    ind = CONFIG.industries.find(function (i) { return i.enabled && i.fallback; });
  }
  if (!ind) return send(res, 400, { error: "invalid_industry" });
  if (body.consent !== true) return send(res, 400, { error: "consent_required" });
  var bn = sanitizeBusinessName(body.business_name);

  // Rate limits + daily spend circuit breaker
  var ip = String(req.headers["x-forwarded-for"] || (req.socket && req.socket.remoteAddress) || "unknown").split(",")[0].trim();
  var perIpHour = Number(env("DEMO_PER_IP_HOURLY_LIMIT", "3"));
  var perIpDay = Number(env("DEMO_PER_IP_DAILY_LIMIT", "6"));
  var budget = Number(env("DEMO_DAILY_BUDGET_USD", "10"));
  var globalCap = Math.min(Number(env("DEMO_GLOBAL_DAILY_SESSION_CAP", "40")), Math.floor(budget / (COST_PER_MIN_USD * (MAX_SECONDS / 60))));
  var h = await incr("vdm:ip:h:" + ip + ":" + new Date().toISOString().slice(0, 13), 3600);
  var d = await incr("vdm:ip:d:" + ip + ":" + today(), 86400);
  if (h.n > perIpHour || d.n > perIpDay) return send(res, 429, { error: "rate_limited", message: "You've reached the demo limit for now. Book a strategy call to hear a full custom demo." }, { "Retry-After": "3600" });
  var wantLive = body.mode === "live";
  var vars0 = buildDynamicVariables(ind, bn.value, other);
  if (!wantLive) {
    return send(res, 200, { mode: "dry_run", reason: "quick_preview", industry: ind.slug, business_name_used: vars0.business_name, business_name_rejected: bn.rejected, business_name_reason: bn.reason, dynamic_variables: vars0, max_duration_seconds: MAX_SECONDS, demo_script: ind.demo_script.map(function (l) { return { role: l.role, text: l.text.split("{{business_name}}").join(vars0.business_name) }; }), rate_limit_store: h.store });
  }
  var g = await incr("vdm:global:d:" + today(), 86400);
  if (g.n > globalCap) return send(res, 429, { error: "daily_cap_reached", message: "Today's live demo capacity is used up. Book a strategy call and we'll run a custom demo for you." });

  var vars = buildDynamicVariables(ind, bn.value, other);
  var out = { industry: ind.slug, business_name_used: vars.business_name, business_name_rejected: bn.rejected, business_name_reason: bn.reason,
    dynamic_variables: vars, max_duration_seconds: MAX_SECONDS, demo_script: ind.demo_script.map(function (l) { return { role: l.role, text: l.text.split("{{business_name}}").join(vars.business_name) }; }),
    rate_limit_store: g.store };

  var live = env("DEMO_LIVE_ENABLED", "false") === "true";
  var key = env("ELEVENLABS_API_KEY"), agent = env("ELEVENLABS_DEMO_AGENT_ID");
  if (!live || !key || !agent) {
    out.mode = "dry_run";
    out.reason = !live ? "live_disabled" : "missing_server_credentials";
    return send(res, 200, out);
  }
  try {
    var r = await fetch("https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=" + encodeURIComponent(agent), { headers: { "xi-api-key": key } });
    if (!r.ok) { out.mode = "dry_run"; out.reason = "elevenlabs_unavailable_" + r.status; return send(res, 200, out); }
    var j = await r.json();
    out.mode = "live"; out.signed_url = j.signed_url;
    return send(res, 200, out);
  } catch (e) {
    out.mode = "dry_run"; out.reason = "elevenlabs_unreachable";
    return send(res, 200, out);
  }
}
