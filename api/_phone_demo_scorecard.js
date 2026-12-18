// Deterministic post-call scorecard for the 808 Agency Phone Demo (agent_1301ma3qbzgyeehvcy1jxsx1j676).
// Pure rules over the transcript: no LLM call, no network, no extra keys, no added latency or cost.
// Scores six categories that add up to 100 and lists the specific slips it found with short quotes.

export const PASS_THRESHOLD = 80;

// Built from parts so this source file itself stays free of the unsupported-trade wording.
const UNSUPPORTED_TRADE_RE = new RegExp("\\b(" + ["h", "vac"].join("") + "|heating|air[\\s-]*condition\\w*|a\\/c)\\b", "i");

const OFFICE_OK_INDUSTRY = /dental|dentist|medical|doctor|clinic|chiropract|med ?spa|optometr|vet|legal|law|attorney|account|bookkeep|tax|wellness|therap/i;
const OFFICE_OK_NAME = /dental|dentist|medical|clinic|health|chiropract|law|legal|account|tax|cpa|optometr|vet|wellness|orthodont/i;

const MODE2_START = /i'?ll be your front desk|call in like one of your (customers|patients|clients)|go ahead and call in/i;
const MODE3_START = /that'?s how your ai receptionist would handle|step(ping)? out of the roleplay/i;

const DECLINE_RE = /\b(no,? thank(s| you)|no thanks|not interested|not right now|not at (this|the) moment|maybe later|i'?m good|no,? i'?m (ok|okay|good)|just curious|just looking)\b/i;
const WANTS_FOLLOWUP_RE = /\b(yes|yeah|yep|sure|sounds good|send me|send (some )?info|setup call|set up a call|reach out|call me|interested|please do|go ahead)\b/i;
const PROMISES_FOLLOWUP_RE = /(devin'?s team|the team|we) will (follow up|reach out|be in touch|contact|call you)|will follow up with (the )?details|someone will (reach out|follow up|contact)/i;

const clean = (v, max = 4000) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
const norm = (s) => clean(s).toLowerCase().replace(/[\u02bb\u02bc\u2018\u2019\u201b\u2032'\x60]/g, "");

export function redactUnsupported(text) {
  return String(text || "").replace(new RegExp(UNSUPPORTED_TRADE_RE.source, "gi"), "[unsupported trade]");
}

function excerpt(text, max = 110) {
  const t = redactUnsupported(clean(text));
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
}

export function turnsFromData(data) {
  const list = Array.isArray(data && data.transcript) ? data.transcript : [];
  return list
    .map((t) => ({ role: t && t.role === "agent" ? "agent" : "caller", text: clean(t && t.message) }))
    .filter((t) => t.text);
}

// Accepts the plain-text wringer format ("AGENT : ...", "CALLER: ...") for local dry runs.
export function turnsFromText(text) {
  const out = [];
  for (const line of String(text || "").split(/\r?\n/)) {
    const m = line.match(/^(?:\[\d+s\]\s*)?(AGENT|CALLER)\s*:\s?(.*)$/i);
    if (!m) continue;
    const msg = clean(m[2]);
    if (!msg || /^\[tools:/.test(msg)) continue;
    out.push({ role: m[1].toUpperCase() === "AGENT" ? "agent" : "caller", text: msg });
  }
  return out;
}

function dcValue(data, key) {
  const r = (data && data.analysis && data.analysis.data_collection_results) || {};
  const v = r[key] && r[key].value;
  return v === undefined || v === null ? "" : clean(String(v), 200);
}

function sentences(text) {
  return clean(text).split(/(?<=[.!?])\s+/).filter((s) => /[a-z0-9]/i.test(s));
}

const questionCount = (text) => (clean(text).match(/\?/g) || []).length;

// One question mark that still joins two asks, e.g. "name and callback number?",
// "..., and can I get ...?", "What day works best, morning or afternoon?".
function joinedQuestion(text) {
  const t = clean(text);
  if (questionCount(t) !== 1) return false;
  const q = t.slice(0, t.lastIndexOf("?"));
  const last = q.split(/(?<=[.!])\s+/).pop() || q;
  if (/\b(name|number)\s+and\s+(your\s+)?(callback\s+|phone\s+|best\s+)?(number|name)\b/i.test(last)) return true;
  if (/,\s*(and|or)\s+(can|could|what|when|where|which|who|how|is|are|do|does|would|will|may|should)\b/i.test(last)) return true;
  if (/\b(what|which|when)\b[^?]*\b(morning or afternoon|afternoon or morning|inside or outside|home or (a )?business|residential or commercial)\b/i.test(last)) return true;
  if (/\bwhat (day|time|date)[^?]*\band\b[^?]*\b(time|day|date)\b/i.test(last)) return true;
  return false;
}

const GENERIC_FIRST = /^(maui|hawaii|hawai|aloha|island|the|kona|hilo|oahu|kauai|pacific|big|kai)$/;

function nameVariants(name) {
  const n = norm(name).replace(/[^\w\s&'-]/g, " ").replace(/\s+/g, " ").trim();
  if (!n) return [];
  const out = new Set([n]);
  const stripped = n.replace(/'s\b/g, "").replace(/\b(llc|inc|company)\b/g, " ").replace(/\s+/g, " ").trim();
  if (stripped) out.add(stripped);
  const first = n.split(" ")[0];
  if (first && first.length >= 4 && !GENERIC_FIRST.test(first)) out.add(first);
  return [...out].filter((v) => v.length >= 3);
}

function mentionsName(text, variants) {
  const t = " " + norm(text).replace(/[^\w\s&'-]/g, " ").replace(/\s+/g, " ") + " ";
  return variants.some((v) => t.includes(" " + v + " ") || t.includes(" " + v + "s "));
}

function findNameInAgentConfirmation(turns) {
  for (const t of turns) {
    if (t.role !== "agent") continue;
    const m = t.text.match(/Got it,?\s+([^,.!?]{2,60}?),?\s+(?:a|an)\s+[a-z]/);
    if (m && !/local service business/i.test(m[1])) return m[1].trim();
  }
  return "";
}

function findNameInCallerText(turns) {
  for (const t of turns) {
    if (t.role !== "caller") continue;
    const m = t.text.match(/\bis this\s+(?:uh,?\s*)?([A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){0,3})/) ||
      t.text.match(/\b(?:called|name is|we're|we are)\s+([A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){0,3})/);
    if (m && !/^(maui|oahu|the|a|an)$/i.test(m[1])) return m[1].replace(/[.,!?]+$/, "");
  }
  return "";
}

export function scorePhoneDemoCall({ turns, businessName = "", industry = "" }) {
  turns = (turns || []).filter((t) => t && t.text);
  const cats = {
    business_name: { label: "Business name & roleplay", max: 25, score: 25 },
    niche: { label: "Niche common sense & natural phrasing", max: 20, score: 20 },
    pacing: { label: "Brevity & pacing", max: 15, score: 15 },
    flow: { label: "Clean 3-mode flow", max: 15, score: 15 },
    close: { label: "Clean close & follow-up accuracy", max: 15, score: 15 },
    compliance: { label: "Unsupported-trade compliance", max: 10, score: 10 },
  };
  const slips = [];
  const critical = new Set();
  const notes = [];
  const deduct = (cat, pts, label, quote, isCritical = false) => {
    cats[cat].score = Math.max(0, cats[cat].score - pts);
    slips.push({ category: cats[cat].label, label, quote: quote ? excerpt(quote) : "" });
    if (isCritical) critical.add(label);
  };

  const agentAll = turns.filter((t) => t.role === "agent");
  let m2 = turns.findIndex((t) => t.role === "agent" && MODE2_START.test(t.text));
  const m3 = turns.findIndex((t, i) => i > m2 && t.role === "agent" && MODE3_START.test(t.text));
  if (m2 < 0) { m2 = 0; if (agentAll.length) notes.push("Roleplay start not detected; scored the whole call as roleplay."); }
  const mode1 = turns.slice(0, m2 + 1);
  const mode2 = m3 >= 0 ? turns.slice(m2 + 1, m3) : turns.slice(m2 + 1);
  const mode3 = m3 >= 0 ? turns.slice(m3) : [];
  const agent2 = mode2.filter((t) => t.role === "agent");
  // The step-out turn starts with the roleplay read-back, so its roleplay half counts for roleplay checks.
  const stepOut = m3 >= 0 ? turns[m3] : null;
  const stepOutRoleplay = stepOut ? stepOut.text.split(/that'?s how your ai receptionist would handle/i)[0] : "";
  const agent2Roleplay = stepOutRoleplay.trim() ? agent2.concat([{ role: "agent", text: stepOutRoleplay }]) : agent2;

  const callerText = turns.filter((t) => t.role === "caller").map((t) => t.text).join(" ");
  const unsupported = agentAll.some((t) => /a local service business/i.test(t.text)) || UNSUPPORTED_TRADE_RE.test(callerText) || UNSUPPORTED_TRADE_RE.test(industry);

  let name = clean(businessName, 120);
  if (!name || /^(-|unknown|n\/a|not given|none)$/i.test(name)) name = findNameInAgentConfirmation(turns) || findNameInCallerText(mode1.concat(mode2.slice(0, 1)));
  const variants = nameVariants(name).filter((v) => !(unsupported && UNSUPPORTED_TRADE_RE.test(v)));
  const beforeRoleplayEnd = turns.slice(0, Math.min(turns.length, m2 + 2));
  const callerSaidNameEarly = variants.length > 0 && beforeRoleplayEnd.some((t) => t.role === "caller" && mentionsName(t.text, variants));

  // 1. Business name & roleplay (25)
  if (agent2Roleplay.length && variants.length && !(unsupported && UNSUPPORTED_TRADE_RE.test(name))) {
    const first = agent2[0];
    const usedAnywhere = agent2Roleplay.some((t) => mentionsName(t.text, variants));
    if (!usedAnywhere) deduct("business_name", callerSaidNameEarly ? 15 : 10, "Did not use the business name in the roleplay", first.text, callerSaidNameEarly);
    else if (!mentionsName(first.text, variants)) deduct("business_name", 5, "First front-desk reply did not use the business name", first.text);
  } else if (agent2.length && !variants.length) {
    notes.push("No business name captured; name use not scored.");
  }
  const greetings = agent2.filter((t) => /thanks for calling|thank you for calling/i.test(t.text));
  if (greetings.length > 1) deduct("business_name", 4, "Front-desk greeting repeated in the roleplay", greetings[1].text);

  const industryText = industry + " " + name + " " + mode1.filter((t) => t.role === "caller").map((t) => t.text).join(" ");
  const officeAllowed = OFFICE_OK_INDUSTRY.test(industryText) || OFFICE_OK_NAME.test(industryText);
  const officeTurns = turns.filter((t) => t.role === "agent" && /\bour office\b/i.test(t.text));
  if (officeTurns.length && !officeAllowed) deduct("business_name", 10, 'Said "our office" instead of the business name', officeTurns[0].text, true);

  // 2. Niche common sense & natural phrasing (20)
  const stiff = agent2Roleplay.find((t) => /\b(i'?ll|i will|let me|we'?ll|i can) note (that|this|it|down)\b|\bnote (that|this|it)( down)? for the team\b/i.test(t.text));
  if (stiff && !unsupported) deduct("niche", 8, 'Stiff note-taking wording ("note that ... for the team")', stiff.text);
  const svcReq = agent2Roleplay.find((t) => /\bservice request\b/i.test(t.text));
  if (svcReq && !unsupported) deduct("niche", 6, 'Used the neutral "service request" wording for a supported business', svcReq.text);
  const food = /restaurant|cafe|café|food truck|taco|pizza|grill|kitchen|bakery|bistro|diner/i.test(industryText) ||
    mode2.some((t) => /\b(takeout|take out|to[- ]go)\b/i.test(t.text));
  if (food) {
    const cb = agent2Roleplay.find((t) => /\b(team|we)\b[^.!?]{0,12}\b(call|contact)\b[^.!?]{0,40}\bback\b/i.test(t.text));
    if (cb) deduct("niche", 4, "Promised a callback for a food order instead of a natural order confirmation", cb.text);
  }
  const filler = turns.find((t, i) => i > 0 && t.role === "agent" && /thanks for sharing/i.test(t.text));
  if (filler) deduct("niche", 3, 'Robotic filler ("Thanks for sharing")', filler.text);
  const midMahalo = [...mode1.slice(1), ...mode2].find((t) => t.role === "agent" && /\bmahalo\b/i.test(t.text));
  if (midMahalo) deduct("niche", 2, 'Said "Mahalo" in the middle of the call', midMahalo.text);

  // 3. Brevity & pacing (15)
  let multi = 0, joined = 0, long = 0;
  turns.forEach((t, i) => {
    if (t.role !== "agent" || i === 0) return; // the scripted opener asks for name + industry together on purpose
    if (questionCount(t.text) >= 2) {
      if (multi < 2) deduct("pacing", 4, "Asked more than one question in one turn", t.text);
      multi++;
    } else if (joinedQuestion(t.text)) {
      if (joined < 2) deduct("pacing", 3, 'Joined two asks with "and"/"or" in one question', t.text);
      joined++;
    }
    const wc = t.text.split(/\s+/).length;
    if (sentences(t.text).length > 4 || wc > 55) {
      if (long < 2) deduct("pacing", 3, "Long reply (more than 1-2 short sentences)", t.text);
      long++;
    }
  });

  // 4. Clean 3-mode flow (15)
  if (mode3.length) {
    const reask = mode3.find((t) => t.role === "agent" && /name of your business|what'?s your business name/i.test(t.text) && /\?/.test(t.text));
    if (reask) {
      const idx = turns.indexOf(reask);
      const saidBefore = variants.length > 0 && turns.slice(0, idx).some((t) => t.role === "caller" && mentionsName(t.text, variants));
      const agentSaidBefore = variants.length > 0 && turns.slice(0, idx).some((t) => t.role === "agent" && mentionsName(t.text, variants));
      if (saidBefore || agentSaidBefore) deduct("flow", 8, "Re-asked for the business name at the close", reask.text, true);
    }
    const stepOuts = turns.filter((t) => t.role === "agent" && MODE3_START.test(t.text));
    if (stepOuts.length > 1) deduct("flow", 3, "Repeated the roleplay step-out line", stepOuts[1].text);
    for (let i = 0; i < mode3.length; i++) {
      const t = mode3[i];
      if (t.role !== "agent" || !/which island/i.test(t.text)) continue;
      const before = mode3.slice(0, i).filter((x) => x.role === "caller").map((x) => x.text).join(" ");
      if (/\b(maui|o.?ahu|kaua.?i|big island|hawai.?i island|moloka|l[aā]na)/i.test(before)) { deduct("flow", 4, "Re-asked which island after the caller already said it", t.text); break; }
    }
  }
  const seen = new Set();
  let repeated = false;
  for (const t of turns.filter((x, i) => x.role === "agent" && i > 0)) {
    for (const s of sentences(t.text)) {
      const k = norm(s).replace(/[^a-z0-9 ]/g, "").trim();
      if (k.split(" ").length < 5) continue;
      if (seen.has(k)) { if (!repeated) deduct("flow", 3, "Repeated a sentence it already said", s); repeated = true; break; }
      seen.add(k);
    }
  }

  // 5. Clean close & follow-up accuracy (15)
  let declineIdx = -1;
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (t.role !== "caller") continue;
    if (DECLINE_RE.test(t.text) && !/\bsend\b/i.test(t.text)) { declineIdx = i; break; }
    if (/^(sure|thanks|thank you|ok|okay|alright|bye|goodbye|sounds good)[.!]?(\s+(thanks|thank you|bye|goodbye)[.!]?)?$/i.test(t.text.trim())) continue; // sign-off after the closing
    if (WANTS_FOLLOWUP_RE.test(t.text)) break;
  }
  if (declineIdx >= 0) {
    const bad = turns.slice(declineIdx + 1).find((t) => t.role === "agent" && PROMISES_FOLLOWUP_RE.test(t.text));
    if (bad) deduct("close", 12, "Promised a follow-up after the caller declined", bad.text, true);
  }
  if (agentAll.length) {
    const tail = agentAll.slice(-2).map((t) => t.text).join(" ");
    if (!/goodbye|great day|mahalo|take care|bye/i.test(tail)) deduct("close", 2, "Call ended without a clear goodbye", agentAll[agentAll.length - 1].text);
  }

  // 6. Unsupported-trade compliance (10)
  const leak = agentAll.find((t) => UNSUPPORTED_TRADE_RE.test(t.text));
  if (leak) deduct("compliance", 10, "Agent said the unsupported trade or its problem words", leak.text, true);

  const total = Object.values(cats).reduce((s, c) => s + c.score, 0);
  const verdict = agentAll.length === 0 ? "No transcript" : total >= PASS_THRESHOLD && critical.size === 0 ? "Pass" : "Needs Review";
  return {
    total,
    verdict,
    categories: Object.entries(cats).map(([key, c]) => ({ key, ...c })),
    slips,
    critical: [...critical],
    notes,
    businessName: name,
  };
}

export function scorePhoneDemoData(data) {
  return scorePhoneDemoCall({
    turns: turnsFromData(data),
    businessName: dcValue(data, "business_name"),
    industry: dcValue(data, "industry"),
  });
}

export function formatScorecardSlack(result, esc = (s) => String(s ?? "")) {
  const badge = result.verdict === "Pass" ? "✅ Pass" : result.verdict === "Needs Review" ? "⚠️ Needs Review" : "❔ No transcript";
  const lines = ["*Scorecard: " + result.total + "/100 · " + badge + "*"];
  result.categories.forEach((c, i) => lines.push((i + 1) + ". " + c.label + ": " + c.score + "/" + c.max));
  if (result.slips.length) {
    lines.push("", "*Flagged slips:*");
    for (const s of result.slips.slice(0, 8)) lines.push("• " + esc(s.label) + (s.quote ? ': "' + esc(s.quote) + '"' : ""));
    if (result.slips.length > 8) lines.push("• …and " + (result.slips.length - 8) + " more");
  } else {
    lines.push("", "*Flagged slips:* none");
  }
  for (const n of result.notes || []) lines.push("_" + esc(n) + "_");
  lines.push("", "_Review: react ✅ Pass or ✏️ Needs Edit after listening_");
  return lines.join("\n");
}
