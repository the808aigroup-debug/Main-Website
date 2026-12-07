// server/ai-visibility/http.ts
import { existsSync, readFileSync } from "node:fs";
import path2 from "node:path";

// server/ai-visibility/places.ts
var DETAILS_FIELD_MASK = [
  "id",
  "displayName",
  "formattedAddress",
  "addressComponents",
  "location",
  "googleMapsUri",
  "businessStatus",
  "types",
  "primaryType",
  "primaryTypeDisplayName",
  "pureServiceAreaBusiness",
  "photos",
  "nationalPhoneNumber",
  "internationalPhoneNumber",
  "websiteUri",
  "regularOpeningHours",
  "rating",
  "userRatingCount",
  "editorialSummary",
  "reviews",
  "paymentOptions",
  "accessibilityOptions",
  "parkingOptions",
  "outdoorSeating",
  "liveMusic",
  "takeout",
  "delivery",
  "dineIn",
  "curbsidePickup",
  "reservable",
  "restroom",
  "goodForChildren",
  "goodForGroups",
  "allowsDogs",
  "menuForChildren",
  "goodForWatchingSports"
].join(",");
var COMPETITOR_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.primaryTypeDisplayName",
  "places.googleMapsUri"
].join(",");

// shared/snapshot-brand.ts
var SNAPSHOT_DEFAULTS = {
  name: "Salty Trades Media",
  legalName: "Salty Trades Media",
  shortName: "Salty",
  wordmark: "Salty Trades",
  wordmarkSub: "Media",
  logoUrl: "",
  color: "#0B0B0B",
  accent: "#FFD400",
  ink: "#0B0B0B",
  salt: "#F5F3EE",
  signal: "#9BB0B0",
  bookingUrl: "",
  siteUrl: "",
  email: "hello@saltytrades.example",
  phone: "",
  tagline: "Sharp work for businesses that are done whispering.",
  heroKicker: "Salty Trades Media",
  heroHeadline: "Come in loud.",
  heroAccent: "Leave a mark.",
  heroBody: "A black-and-yellow shop for four trades: custom websites, an AI voice receptionist, holiday email with a pulse, and a ChatGPT business profile you can actually claim. The free check puts the public Google listing next to one ChatGPT reply. No ranking promises. No borrowed trophies.",
  footerNote: "Demo rebrand of a snapshot site for a fictional agency. No client logos, no invented results, and no live phone line on this page.",
  marquee: [
    "Custom websites",
    "AI voice receptionist",
    "Holiday email",
    "ChatGPT business profile",
    "Google vs ChatGPT"
  ],
  offers: [
    {
      slug: "websites",
      index: "01",
      name: "Custom websites",
      nav: "Websites",
      summary: "A site with a spine. Built around the offer, not a theme with the logo swapped.",
      headline: "A site with a spine.",
      lede: "Custom websites for businesses that want the page to sound like them. Structure, type, and a clear next step. The visibility check can sit on the site so a visitor can see Google and ChatGPT side by side.",
      points: [
        "Designed around the offer, then built to read on a phone and on a wide monitor.",
        "Forms stay on this site. This demo does not send email or text from the page.",
        "The AI Visibility Check can open from the header, the hero, or a service page."
      ],
      aside: "Not a template with a new color poured over it."
    },
    {
      slug: "voice",
      index: "02",
      name: "AI voice receptionist",
      nav: "Voice",
      summary: "The line gets answered when the shop is on a job, at lunch, or closed.",
      headline: "Someone picks up.",
      lede: "An AI voice receptionist trained on the business\u2019s own hours, services, and booking rules. It takes the calls that used to hit voicemail. This demo does not connect a live number.",
      points: [
        "Answers common questions and offers a next step, including a booking handoff when a calendar is connected.",
        "The words come from the business, not a generic script with the city name swapped.",
        "No phone number is published here. A live line is a later install, not part of this preview."
      ],
      aside: "The offer is the build. There is nothing to dial on this demo."
    },
    {
      slug: "holiday-email",
      index: "03",
      name: "Holiday email campaigns",
      nav: "Holiday email",
      summary: "Seasonal mail in the brand\u2019s voice. A sequence, not one blast with tinsel on it.",
      headline: "Holiday mail with bite.",
      lede: "Holiday email campaigns written like the shop talks. A short run for the season: the announcement, the reminder, the last call. No fake open rate and no borrowed list on this page.",
      points: [
        "Copy in the brand voice, for the holiday the business actually runs.",
        "A sequence with a job for each send, not a single newsletter wearing a costume.",
        "This demo does not upload a list or send a message."
      ],
      aside: "Seasonal, specific, and unwilling to sound like a template."
    },
    {
      slug: "chatgpt-profile",
      index: "04",
      name: "Claim your ChatGPT business profile",
      nav: "ChatGPT profile",
      summary: "See the Google listing next to one dated ChatGPT reply. Then claim the profile.",
      headline: "Claim the profile.",
      lede: "Claim your ChatGPT business profile starts with a free AI Visibility Check. Pick the Google listing report or one ChatGPT reply. The page is saved with the request. Answers vary. It does not promise that ChatGPT will recommend the business.",
      points: [
        "Google version: a checklist of the public listing. It is not a Google score and it does not predict rankings.",
        "ChatGPT version: one reply, dated. Answers vary. A sample is labeled as a sample.",
        "Claiming the profile means getting the public facts in shape. The report shows the gap. It does not invent a rank."
      ],
      aside: "Google on one side. One ChatGPT reply on the other."
    }
  ],
  compareTitle: "Two front doors. One honest look.",
  compareBody: "Google is the public listing people scroll. ChatGPT is a single reply, dated, and it changes the next time someone asks. The check shows the one you pick and saves the page. It does not promise a rank, a recommendation, or a flood of calls.",
  googleTitle: "How Google sees you",
  googleBody: "A checklist of the public listing: phone, site, hours, photos, reviews. Not a ranking.",
  chatgptTitle: "What ChatGPT says",
  chatgptBody: "One reply, with the date on it. Answers vary. A sample is marked as a sample.",
  steps: [
    {
      index: "01",
      title: "Name the business",
      body: "Tell us who you are and which area to use. The form is the same for both reports."
    },
    {
      index: "02",
      title: "Pick a door",
      body: "Google is the public listing. ChatGPT is one dated reply. You choose before we build the page."
    },
    {
      index: "03",
      title: "Read what we saved",
      body: "The report stays on a link. This site does not email it and does not text it."
    }
  ],
  voiceWidget: false
};
var DEFAULT_AREAS = ["Coast", "Harbor", "Inland", "Metro", "Not sure yet"];
function consentSentence(who) {
  const name = who.trim() || "the business that runs this site";
  return `I agree to receive text messages from ${name} at the mobile number above, including updates about my request, appointment reminders, and occasional offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out at any time or HELP for help. Consent is not a condition of any purchase. Checking this box does not send a text from this website.`;
}
function pick(env, ...keys) {
  for (const key of keys) {
    const value = env[key]?.trim();
    if (value) return value;
  }
  return "";
}
function hex(value, fallback) {
  return /^#[0-9A-Fa-f]{3,8}$/.test(value) ? value : fallback;
}
function brandFromEnv(env) {
  const base = SNAPSHOT_DEFAULTS;
  const name = pick(env, "AGENCY_NAME", "NEXT_PUBLIC_AGENCY_NAME") || base.name;
  const offers = base.offers.map((offer, index) => ({
    ...offer,
    name: pick(env, `OFFER_${index + 1}_NAME`) || offer.name,
    summary: pick(env, `OFFER_${index + 1}_SUMMARY`) || offer.summary,
    headline: pick(env, `OFFER_${index + 1}_HEADLINE`) || offer.headline
  }));
  return {
    ...base,
    name,
    legalName: pick(env, "AGENCY_LEGAL_NAME") || name,
    shortName: pick(env, "AGENCY_SHORT_NAME") || base.shortName,
    wordmark: pick(env, "WORDMARK") || base.wordmark,
    wordmarkSub: pick(env, "WORDMARK_SUB") || base.wordmarkSub,
    logoUrl: pick(env, "AGENCY_LOGO_URL", "NEXT_PUBLIC_LOGO_URL"),
    color: hex(pick(env, "BRAND_COLOR", "NEXT_PUBLIC_BRAND_COLOR"), base.color),
    accent: hex(pick(env, "BRAND_ACCENT", "NEXT_PUBLIC_BRAND_ACCENT"), base.accent),
    ink: hex(pick(env, "BRAND_INK", "NEXT_PUBLIC_BRAND_INK"), base.ink),
    salt: hex(pick(env, "BRAND_SALT", "NEXT_PUBLIC_BRAND_SALT"), base.salt),
    signal: hex(pick(env, "BRAND_SIGNAL", "NEXT_PUBLIC_BRAND_SIGNAL"), base.signal),
    bookingUrl: pick(env, "BOOKING_URL", "NEXT_PUBLIC_BOOKING_URL"),
    siteUrl: pick(env, "AGENCY_URL", "NEXT_PUBLIC_AGENCY_URL", "APP_BASE_URL"),
    email: pick(env, "AGENCY_EMAIL") || base.email,
    phone: pick(env, "AGENCY_PHONE"),
    tagline: pick(env, "TAGLINE") || base.tagline,
    heroKicker: pick(env, "HERO_KICKER") || base.heroKicker,
    heroHeadline: pick(env, "HERO_HEADLINE") || base.heroHeadline,
    heroAccent: pick(env, "HERO_ACCENT") || base.heroAccent,
    heroBody: pick(env, "HERO_BODY") || base.heroBody,
    footerNote: pick(env, "FOOTER_NOTE") || base.footerNote,
    offers,
    voiceWidget: env.VOICE_WIDGET_ENABLED === "true"
  };
}
function areasFromEnv(env) {
  const raw = env.SERVICE_AREAS?.trim();
  if (!raw) return DEFAULT_AREAS;
  return raw.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 40);
}
function areaLabelFromEnv(env) {
  return env.AREA_LABEL?.trim() || "Region";
}
function publicBrand(env, extras) {
  const brand = brandFromEnv(env);
  const who = brand.legalName || brand.name;
  return {
    ...brand,
    areaLabel: areaLabelFromEnv(env),
    areas: areasFromEnv(env),
    privacyUrl: env.PRIVACY_URL?.trim() || "/privacy-policy",
    smsTermsUrl: env.SMS_TERMS_URL?.trim() || "/sms-terms",
    consentText: extras.consentText || consentSentence(who),
    demo: extras.demo
  };
}
var SNAPSHOT_PUBLIC_FALLBACK = publicBrand({}, { demo: true });

// server/ai-visibility/brand.ts
function getBrand(env = process.env) {
  return brandFromEnv(env);
}

// server/ai-visibility/config.ts
function auditSettings(env = process.env) {
  return {
    gridSize: gridSizeFrom(env.AUDIT_GRID_SIZE),
    radiusMiles: clamp(numberFrom(env.AUDIT_GRID_RADIUS_MILES, 2), 0.5, 15),
    searchRadiusMeters: clamp(numberFrom(env.AUDIT_GRID_SEARCH_RADIUS_METERS, 1600), 200, 5e4),
    competitorRadiusMeters: clamp(numberFrom(env.AUDIT_COMPETITOR_RADIUS_METERS, 8e3), 500, 5e4),
    maxCalls: Math.max(1, Math.round(numberFrom(env.AUDIT_MAX_PLACES_CALLS, 20))),
    concurrency: Math.max(1, Math.round(numberFrom(env.AUDIT_PLACES_CONCURRENCY, 6)))
  };
}
function gridSizeFrom(value) {
  const parsed = Number(value);
  if (parsed === 3 || parsed === 5 || parsed === 7) return parsed;
  return 3;
}
function numberFrom(value, fallback) {
  if (value == null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// server/ai-visibility/store.ts
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
var chains = /* @__PURE__ */ new Map();
function withLock(dir, fn) {
  const previous = chains.get(dir) ?? Promise.resolve();
  const run = previous.then(fn, fn);
  chains.set(
    dir,
    run.then(
      () => void 0,
      () => void 0
    )
  );
  return run;
}
function dataDir(env = process.env) {
  if (env.DATA_DIR?.trim()) return env.DATA_DIR.trim();
  if (env.VERCEL) return path.join("/tmp", "ai-visibility-data");
  return path.join(process.cwd(), "data");
}
function createFileStore(dir) {
  const leadsPath = path.join(dir, "leads.json");
  const reportsDir = path.join(dir, "reports");
  async function readLeads() {
    try {
      const raw = await readFile(leadsPath, "utf8");
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.leads) ? parsed.leads : [];
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  }
  async function writeLeads(leads) {
    await mkdir(dir, { recursive: true });
    const temp = path.join(dir, `.leads-${process.pid}-${Date.now()}.tmp`);
    await writeFile(temp, JSON.stringify({ leads }, null, 2));
    await rename(temp, leadsPath);
  }
  return {
    saveLead(lead) {
      return withLock(dir, async () => {
        const leads = await readLeads();
        leads.push(lead);
        await writeLeads(leads);
      });
    },
    updateLead(id, patch) {
      return withLock(dir, async () => {
        const leads = await readLeads();
        const index = leads.findIndex((lead) => lead.id === id);
        if (index === -1) return;
        leads[index] = { ...leads[index], ...patch };
        await writeLeads(leads);
      });
    },
    listLeads() {
      return withLock(dir, () => readLeads());
    },
    saveReport(report) {
      return withLock(dir, async () => {
        await mkdir(reportsDir, { recursive: true });
        const file = path.join(reportsDir, `${safeId(report.id)}.json`);
        const temp = `${file}.tmp`;
        await writeFile(temp, JSON.stringify(report, null, 2));
        await rename(temp, file);
      });
    },
    async getReport(id) {
      try {
        const raw = await readFile(path.join(reportsDir, `${safeId(id)}.json`), "utf8");
        return JSON.parse(raw);
      } catch (error) {
        if (error.code === "ENOENT") return null;
        throw error;
      }
    }
  };
}
function safeId(id) {
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) {
    throw new Error("That report id is not valid.");
  }
  return id;
}
var singleton = null;
function getStore() {
  if (!singleton) singleton = createFileStore(dataDir());
  return singleton;
}

// server/ai-visibility/ai.ts
var LEGAL_SUFFIXES = /* @__PURE__ */ new Set(["llc", "inc", "incorporated", "co", "company", "ltd", "limited", "corp", "corporation"]);
function buildAiPrompt(category, town) {
  const cleanCategory = category.trim() || "local business";
  const cleanTown = town?.trim() ?? "";
  const place = cleanTown && !/hawaii/i.test(cleanTown) ? `${cleanTown}, Hawaii` : cleanTown || "Hawaii";
  return `best ${cleanCategory} in ${place}`;
}
function businessNamedIn(answer, businessName) {
  const answerWords = words(answer);
  const candidate = words(businessName);
  if (candidate.length === 0) return false;
  if (candidate.join("").length < 4) return false;
  if (candidate.length === 1 && candidate[0].length < 10) return false;
  return includesSequence(answerWords, candidate);
}
function words(value) {
  return value.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean).filter((word) => !LEGAL_SUFFIXES.has(word));
}
function includesSequence(haystack, needle) {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  for (let index = 0; index <= haystack.length - needle.length; index += 1) {
    let matched = true;
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (haystack[index + offset] !== needle[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}
var PROVIDERS = [
  {
    id: "openai",
    label: "ChatGPT",
    envKey: "OPENAI_API_KEY",
    modelKey: "OPENAI_MODEL",
    defaultModel: "gpt-4o-mini",
    ask: askOpenAiCompatible("https://api.openai.com/v1/chat/completions")
  },
  {
    id: "anthropic",
    label: "Claude",
    envKey: "ANTHROPIC_API_KEY",
    modelKey: "ANTHROPIC_MODEL",
    defaultModel: "claude-3-5-haiku-latest",
    ask: askAnthropic
  },
  {
    id: "gemini",
    label: "Gemini",
    envKey: "GEMINI_API_KEY",
    modelKey: "GEMINI_MODEL",
    defaultModel: "gemini-2.5-flash",
    ask: askGemini
  },
  {
    id: "perplexity",
    label: "Perplexity",
    envKey: "PERPLEXITY_API_KEY",
    modelKey: "PERPLEXITY_MODEL",
    defaultModel: "sonar",
    ask: askOpenAiCompatible("https://api.perplexity.ai/chat/completions")
  },
  {
    id: "xai",
    label: "Grok",
    envKey: "XAI_API_KEY",
    modelKey: "XAI_MODEL",
    defaultModel: "grok-3",
    ask: askOpenAiCompatible("https://api.x.ai/v1/chat/completions")
  }
];
var SYSTEM_PROMPT = "Answer as a local recommendation. Name real businesses you know, or say you do not know specific businesses. Do not invent a business to fill the list.";
function askOpenAiCompatible(url) {
  return async (prompt, apiKey, model, fetchImpl) => {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 300,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt }
        ]
      }),
      signal: AbortSignal.timeout(25e3)
    });
    const payload = await readJson(response, apiKey);
    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || text.trim().length === 0) {
      throw new Error("The model returned an empty reply.");
    }
    return text;
  };
}
async function askAnthropic(prompt, apiKey, model, fetchImpl) {
  const response = await fetchImpl("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      max_tokens: 300,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: prompt }]
    }),
    signal: AbortSignal.timeout(25e3)
  });
  const payload = await readJson(response, apiKey);
  const block = payload?.content?.find((item) => item.type === "text");
  const text = block && block.type === "text" ? block.text?.trim() : "";
  if (!text) throw new Error("The model returned an empty reply.");
  return text;
}
async function askGemini(prompt, apiKey, model, fetchImpl) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `${SYSTEM_PROMPT}

${prompt}` }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 300 }
    }),
    signal: AbortSignal.timeout(25e3)
  });
  const payload = await readJson(response, apiKey);
  const text = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("\n");
  if (!text || text.trim().length === 0) throw new Error("The model returned an empty reply.");
  return text;
}
async function readJson(response, apiKey) {
  const text = await response.text();
  const cleaned = text.replaceAll(apiKey, "[redacted]");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}. ${cleaned.replace(/\s+/g, " ").slice(0, 160)}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("The model returned a body we could not read.");
  }
}

// server/ai-visibility/budget.ts
var LIST_PRICES_USD = {
  /** Place Details Enterprise + Atmosphere, per request, above the free cap. */
  placeDetailsEnterpriseAtmosphere: 25 / 1e3,
  /** Text Search Enterprise, per request, above the free cap. */
  textSearchEnterprise: 35 / 1e3,
  /** Text Search Essentials (IDs Only) is unlimited at no charge. */
  textSearchIdsOnly: 0
};

// server/ai-visibility/assistant-brief.ts
function assistantQuestions(businessName, town, service) {
  const place = town.trim() || "Hawaii";
  const where = /hawaii/i.test(place) ? place : `${place}, Hawaii`;
  return {
    known: `What do you know about ${businessName} in ${where}?`,
    recommend: `Who would you recommend for ${service} in ${where}?`
  };
}
function compareAnswerToListing(answer, place, service) {
  const haystack = answer.toLowerCase();
  const phone = place.nationalPhoneNumber || place.internationalPhoneNumber || "";
  const phoneDigits = phone.replace(/\D/g, "").slice(-7);
  const host = websiteHost(place.websiteUri);
  const hours = place.weekdayDescriptions.join(" ");
  const category = place.primaryTypeDisplayName || service;
  return [
    {
      label: "Name",
      listing: place.name,
      status: businessNamedIn(answer, place.name) ? "mentioned" : "not mentioned"
    },
    phoneStatus(phone, phoneDigits, haystack),
    hoursStatus(hours, haystack),
    {
      label: "Website",
      listing: place.websiteUri || "",
      status: !place.websiteUri ? "not on the listing" : host && haystack.includes(host) ? "mentioned" : "not mentioned"
    },
    {
      label: "Category",
      listing: category ? `${category}. A separate services menu is not in the public listing.` : "",
      status: !category ? "not on the listing" : haystack.includes(category.toLowerCase()) ? "mentioned" : "not mentioned"
    }
  ];
}
function sampleAssistantBrief(place, service, askedOn) {
  const town = place.town || "Hawaii";
  const questions = assistantQuestions(place.name, town, service);
  const host = websiteHost(place.websiteUri);
  const known = `I know the name ${place.name} in ${town}. I do not have a confirmed phone number or opening hours. ${host ? `A site mentioned with that name is ${host}.` : "I do not have a website for them."}`;
  const recommend = `For ${service.toLowerCase()} in ${town}, I would look at local listings. I am not recommending ${place.name}, and this answer can change.`;
  return {
    sample: true,
    provider: "sample",
    model: null,
    promptTokens: null,
    completionTokens: null,
    askedOn,
    questions: [
      { question: questions.known, answer: known },
      { question: questions.recommend, answer: recommend }
    ],
    comparisons: compareAnswerToListing(`${known} ${recommend}`, place, service)
  };
}
function websiteHost(uri) {
  if (!uri) return "";
  try {
    return new URL(uri).host.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}
function phoneStatus(phone, last7, haystack) {
  if (!phone) return { label: "Phone", listing: "", status: "not on the listing" };
  const digits = haystack.replace(/\D/g, "");
  return { label: "Phone", listing: phone, status: last7.length >= 7 && digits.includes(last7) ? "mentioned" : "not mentioned" };
}
function hoursStatus(hours, haystack) {
  if (!hours.trim()) return { label: "Hours", listing: "", status: "not on the listing" };
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const listedDays = days.filter((day) => hours.toLowerCase().includes(day));
  const mentioned = listedDays.some((day) => haystack.includes(day));
  return { label: "Hours", listing: hours, status: mentioned ? "mentioned" : "not mentioned" };
}

// server/ai-visibility/grid.ts
var MILES_PER_DEGREE_LAT = 69;
function buildGrid(centerLat, centerLng, size, radiusMiles) {
  if (size !== 3 && size !== 5 && size !== 7) {
    throw new Error("Grid size must be 3, 5, or 7.");
  }
  if (!(radiusMiles > 0 && radiusMiles <= 15)) {
    throw new Error("Grid radius must be greater than 0 and at most 15 miles.");
  }
  if (!Number.isFinite(centerLat) || !Number.isFinite(centerLng)) {
    throw new Error("A map location is required to build the grid.");
  }
  const latSpan = radiusMiles / MILES_PER_DEGREE_LAT;
  const milesPerDegreeLng = MILES_PER_DEGREE_LAT * Math.cos(centerLat * Math.PI / 180);
  const lngSpan = milesPerDegreeLng === 0 ? latSpan : radiusMiles / milesPerDegreeLng;
  const points = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const rowOffset = row / (size - 1) * 2 - 1;
      const colOffset = col / (size - 1) * 2 - 1;
      points.push({
        row,
        col,
        latitude: roundCoord(centerLat + rowOffset * latSpan),
        longitude: roundCoord(centerLng + colOffset * lngSpan),
        rank: null,
        displayRank: "\u2014"
      });
    }
  }
  return points;
}
function roundCoord(value) {
  return Math.round(value * 1e5) / 1e5;
}
function summarizeRanks(points) {
  const failed = points.filter((point) => point.displayRank === "\u2014").length;
  const usable = points.filter((point) => point.displayRank !== "\u2014");
  if (usable.length === 0) {
    return { averageRank: null, averageRankLabel: "Not available", pointsFailed: failed };
  }
  const total = usable.reduce((sum, point) => sum + (point.rank ?? 21), 0);
  const average = Math.round(total / usable.length * 10) / 10;
  const outside = usable.some((point) => point.rank == null);
  return {
    averageRank: average,
    averageRankLabel: outside ? `${average.toFixed(1)} (20+ counts as 21)` : average.toFixed(1),
    pointsFailed: failed
  };
}

// server/ai-visibility/scoring.ts
var CHECK_WEIGHTS = {
  website: 10,
  phone: 10,
  hours: 10,
  editorial: 8,
  primary: 10,
  secondary: 8,
  photos: 10,
  reviewCount: 10,
  rating: 8,
  recentReviews: 8,
  attributes: 4,
  businessStatus: 4
};
var THRESHOLDS = {
  editorialMinChars: 25,
  photoMin: 5,
  photoApiMax: 10,
  reviewCountMin: 10,
  ratingMin: 4,
  recentReviewDays: 90
};
var GENERIC_TYPES = /* @__PURE__ */ new Set([
  "establishment",
  "point_of_interest",
  "geocode",
  "political",
  "premise",
  "street_address",
  "route",
  "plus_code",
  "locality",
  "sublocality",
  "sublocality_level_1",
  "neighborhood",
  "administrative_area_level_1",
  "administrative_area_level_2",
  "administrative_area_level_3",
  "country",
  "postal_code",
  "postal_code_prefix",
  "colloquial_area"
]);
var ATTRIBUTE_CATEGORIES = /* @__PURE__ */ new Set([
  "restaurant",
  "cafe",
  "bar",
  "bakery",
  "meal_takeaway",
  "meal_delivery",
  "food",
  "lodging",
  "hotel",
  "store",
  "shopping_mall",
  "supermarket",
  "grocery_or_supermarket",
  "night_club"
]);
function totalWeight() {
  return Object.values(CHECK_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
}
function scoreDisclaimer(agencyName) {
  const who = agencyName.trim();
  const owner = who ? `${who}'s own checklist` : "an in-house checklist";
  return `This percentage is ${owner}. It only counts public fields we can read from the Google Places API. It is not a Google score, and it does not predict rankings.`;
}
function scorePlace(place, now, agencyName) {
  const checks = [
    websiteCheck(place),
    phoneCheck(place),
    hoursCheck(place),
    editorialCheck(place),
    primaryCheck(place),
    secondaryCheck(place),
    photosCheck(place),
    reviewCountCheck(place),
    ratingCheck(place),
    recentReviewsCheck(place, now),
    attributesCheck(place),
    statusCheck(place)
  ];
  const scored = checks.filter((check2) => check2.status !== "unknown");
  const passed = scored.filter((check2) => check2.status === "pass");
  const scoredWeight = sumWeights(scored);
  const passedWeight = sumWeights(passed);
  const percent = scoredWeight === 0 ? 0 : Math.round(passedWeight / scoredWeight * 100);
  return {
    percent,
    passedWeight,
    scoredWeight,
    totalWeight: totalWeight(),
    checks,
    disclaimer: scoreDisclaimer(agencyName)
  };
}
function sumWeights(checks) {
  return checks.reduce((sum, check2) => sum + check2.weight, 0);
}
function check(id, title, status, checked, result, fix) {
  return { id, title, weight: CHECK_WEIGHTS[id], status, checked, result, fix };
}
function hasWebsite(uri) {
  if (!uri) return false;
  try {
    const url = new URL(uri);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
function websiteCheck(place) {
  const checked = "Whether the public listing includes a website link.";
  const fix = "Add your website in the Google Business Profile editor. It should show on the public listing after Google updates it.";
  if (hasWebsite(place.websiteUri)) {
    let host = place.websiteUri ?? "";
    try {
      host = new URL(place.websiteUri ?? "").host;
    } catch {
      host = place.websiteUri ?? "";
    }
    return check("website", "Website linked", "pass", checked, `A website is linked: ${host}.`, fix);
  }
  return check("website", "Website linked", "fail", checked, "No website link was on the public listing.", fix);
}
function phoneCheck(place) {
  const checked = "Whether the public listing includes a phone number.";
  const fix = "Add a phone number customers can call, and use that same number on your website and truck.";
  const phone = place.nationalPhoneNumber || place.internationalPhoneNumber;
  if (phone) {
    return check("phone", "Phone number", "pass", checked, "A phone number is listed on the public profile.", fix);
  }
  return check("phone", "Phone number", "fail", checked, "No phone number was on the public listing.", fix);
}
function hoursCheck(place) {
  const checked = "Whether regular opening hours were returned for the listing.";
  const fix = "Add your weekly hours. If you serve a whole area, set the hours you actually answer the phone.";
  if (place.hasHours) {
    const days = place.weekdayDescriptions.length;
    const extra = days > 0 ? ` ${days} day line${days === 1 ? "" : "s"} came back.` : "";
    return check("hours", "Opening hours", "pass", checked, `Opening hours are listed.${extra}`, fix);
  }
  return check("hours", "Opening hours", "fail", checked, "No regular hours were on the public listing.", fix);
}
function editorialCheck(place) {
  const checked = "Google's public editorial summary. The owner-written profile description is not in this API, so it is not scored.";
  const fix = "You cannot type this summary yourself. A clear category, a real website, and steady reviews make one more likely. We did not grade the description in your profile editor, because the public Places API does not return it.";
  const text = place.editorialSummary?.trim() ?? "";
  if (text.length >= THRESHOLDS.editorialMinChars) {
    return check(
      "editorial",
      "Editorial summary",
      "pass",
      checked,
      `Google has published an editorial summary (${text.length} characters).`,
      fix
    );
  }
  if (text.length > 0) {
    return check(
      "editorial",
      "Editorial summary",
      "fail",
      checked,
      `Google's editorial summary is only ${text.length} characters. The checklist looks for at least ${THRESHOLDS.editorialMinChars}.`,
      fix
    );
  }
  return check(
    "editorial",
    "Editorial summary",
    "fail",
    checked,
    "Google has not published an editorial summary for this listing.",
    fix
  );
}
function categoryLabel(place) {
  return place.primaryTypeDisplayName || (place.primaryType ? humanizeType(place.primaryType) : null);
}
function humanizeType(type) {
  return type.replace(/_/g, " ");
}
function primaryCheck(place) {
  const checked = "Whether Google returned a primary category for the listing.";
  const fix = "Set a primary category that matches the job you want to be found for.";
  const label = categoryLabel(place);
  if (label) {
    return check("primary", "Primary category", "pass", checked, `Primary category: ${label}.`, fix);
  }
  return check("primary", "Primary category", "fail", checked, "No primary category was returned.", fix);
}
function specificSecondaryTypes(place) {
  const primary = place.primaryType;
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const type of place.types) {
    if (!type || type === primary || GENERIC_TYPES.has(type) || seen.has(type)) continue;
    seen.add(type);
    out.push(type);
  }
  return out;
}
function secondaryCheck(place) {
  const checked = "Additional place types on the public listing, ignoring generic labels such as establishment.";
  const fix = "Add secondary categories only for services you actually offer.";
  const extra = specificSecondaryTypes(place);
  if (extra.length > 0) {
    return check(
      "secondary",
      "Secondary categories",
      "pass",
      checked,
      `Also listed as: ${extra.map(humanizeType).join(", ")}.`,
      fix
    );
  }
  return check(
    "secondary",
    "Secondary categories",
    "fail",
    checked,
    "No additional specific category was returned.",
    fix
  );
}
function photosCheck(place) {
  const checked = `How many photo references the Places API returned. The API stops at ${THRESHOLDS.photoApiMax}, so a larger album looks the same as ${THRESHOLDS.photoApiMax} here.`;
  const fix = "Add recent photos of the work, the crew, and the storefront or vehicle.";
  if (place.photoCount >= THRESHOLDS.photoMin) {
    const cap = place.photoCountCapped ? ` ${THRESHOLDS.photoApiMax} is the API maximum, so the real album may be larger.` : "";
    return check(
      "photos",
      "Photos",
      "pass",
      checked,
      `${place.photoCount} photos returned, which meets the checklist minimum of ${THRESHOLDS.photoMin}.${cap}`,
      fix
    );
  }
  return check(
    "photos",
    "Photos",
    "fail",
    checked,
    `${place.photoCount} photo${place.photoCount === 1 ? "" : "s"} returned. The checklist looks for at least ${THRESHOLDS.photoMin}.`,
    fix
  );
}
function reviewCountCheck(place) {
  const checked = "The public total review count on the listing.";
  const fix = "Ask recent customers for an honest review. Do not buy reviews or screen who you ask.";
  if (place.userRatingCount == null) {
    return check("reviewCount", "Review count", "fail", checked, "No public review count was returned.", fix);
  }
  if (place.userRatingCount >= THRESHOLDS.reviewCountMin) {
    return check(
      "reviewCount",
      "Review count",
      "pass",
      checked,
      `${place.userRatingCount} reviews, at or above the checklist minimum of ${THRESHOLDS.reviewCountMin}.`,
      fix
    );
  }
  return check(
    "reviewCount",
    "Review count",
    "fail",
    checked,
    `${place.userRatingCount} review${place.userRatingCount === 1 ? "" : "s"}. The checklist looks for at least ${THRESHOLDS.reviewCountMin}.`,
    fix
  );
}
function ratingCheck(place) {
  const checked = "The public star rating.";
  const fix = "Read recent comments for a pattern you can fix in the business. New reviews are what move the stars.";
  if (place.rating == null) {
    return check("rating", "Star rating", "fail", checked, "No star rating was returned.", fix);
  }
  const stars = place.rating.toFixed(1);
  if (place.rating >= THRESHOLDS.ratingMin) {
    return check("rating", "Star rating", "pass", checked, `${stars} stars.`, fix);
  }
  return check(
    "rating",
    "Star rating",
    "fail",
    checked,
    `${stars} stars. The checklist looks for at least ${THRESHOLDS.ratingMin.toFixed(1)}.`,
    fix
  );
}
function recentReviewsCheck(place, now) {
  const checked = "Publish dates on the reviews Places returned. That sample is at most 5 reviews, not the full history, and it does not include owner replies.";
  const fix = "A fresh review helps customers see the business is active. This checklist cannot see reply rate or Google posts. Those live in the profile editor, not in the public Places API.";
  const ages = place.reviewPublishTimes.map((iso) => ({ iso, days: daysAgo(now, iso) })).filter((item) => item.days != null);
  if (ages.length > 0) {
    ages.sort((a, b) => a.days - b.days);
    const newest = ages[0];
    const when = newest.iso.slice(0, 10);
    if (newest.days <= THRESHOLDS.recentReviewDays && newest.days >= -1) {
      return check(
        "recentReviews",
        "Recent review activity",
        "pass",
        checked,
        `A returned review was published on ${when}, inside the last ${THRESHOLDS.recentReviewDays} days.`,
        fix
      );
    }
    return check(
      "recentReviews",
      "Recent review activity",
      "fail",
      checked,
      `The newest returned review is ${when}, older than ${THRESHOLDS.recentReviewDays} days.`,
      fix
    );
  }
  if ((place.userRatingCount ?? 0) > 0) {
    return check(
      "recentReviews",
      "Recent review activity",
      "unknown",
      checked,
      `The listing shows ${place.userRatingCount} reviews, but this response did not include review dates, so recency was not scored.`,
      fix
    );
  }
  return check("recentReviews", "Recent review activity", "fail", checked, "No reviews were returned.", fix);
}
function expectsAttributes(place) {
  const types = [place.primaryType, ...place.types];
  return types.some((type) => type != null && ATTRIBUTE_CATEGORIES.has(type));
}
function attributesCheck(place) {
  const checked = "Public attribute fields such as accessibility, payments, parking, and service options.";
  const fix = "Fill in the attributes that fit the business, and skip any that do not apply. Some trades never get these fields from Google. When that happens the check is set aside instead of marked failed.";
  if (place.attributesPresent) {
    const labels = place.attributeLabels.length > 0 ? place.attributeLabels.join(", ") : "fields are present, with the common ones turned off";
    return check("attributes", "Public attributes", "pass", checked, `Attributes returned: ${labels}.`, fix);
  }
  if (!expectsAttributes(place)) {
    return check(
      "attributes",
      "Public attributes",
      "unknown",
      checked,
      "No public attribute fields were returned. This category often has none, so the points were not scored.",
      fix
    );
  }
  return check(
    "attributes",
    "Public attributes",
    "fail",
    checked,
    "No public attribute fields were returned for a category that usually has them.",
    fix
  );
}
function statusCheck(place) {
  const checked = "The business status Google publishes, such as operational or closed.";
  const fix = "If you are open, confirm the listing is not marked closed. If you are closed for a stretch, update the hours.";
  if (!place.businessStatus) {
    return check(
      "businessStatus",
      "Business status",
      "unknown",
      checked,
      "No business status was returned, so this was not scored.",
      fix
    );
  }
  if (place.businessStatus === "OPERATIONAL") {
    return check("businessStatus", "Business status", "pass", checked, "Google marks this listing as operational.", fix);
  }
  const label = place.businessStatus.replace(/_/g, " ").toLowerCase();
  return check("businessStatus", "Business status", "fail", checked, `Google marks this listing as ${label}.`, fix);
}
function daysAgo(now, iso) {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return null;
  return (now.getTime() - time) / 864e5;
}

// server/ai-visibility/sample.ts
var SAMPLE_PLACE_ID = "sample:hale-kai";
function samplePlace(now) {
  const recent = new Date(now.getTime() - 12 * 864e5).toISOString();
  return {
    id: SAMPLE_PLACE_ID,
    name: "Hale Kai Plumbing",
    formattedAddress: "1888 Sample Road, Kihei, HI 96753",
    town: "Kihei",
    latitude: 20.7644,
    longitude: -156.445,
    googleMapsUri: null,
    businessStatus: "OPERATIONAL",
    primaryType: "plumber",
    primaryTypeDisplayName: "Plumber",
    types: ["plumber", "establishment", "point_of_interest"],
    photoCount: 3,
    photoCountCapped: false,
    nationalPhoneNumber: "(808) 555-0148",
    internationalPhoneNumber: "+1 808-555-0148",
    websiteUri: "https://halekai-plumbing.example",
    weekdayDescriptions: [
      "Monday: 8:00 AM \u2013 5:00 PM",
      "Tuesday: 8:00 AM \u2013 5:00 PM",
      "Wednesday: 8:00 AM \u2013 5:00 PM",
      "Thursday: 8:00 AM \u2013 5:00 PM",
      "Friday: 8:00 AM \u2013 5:00 PM",
      "Saturday: Closed",
      "Sunday: Closed"
    ],
    hasHours: true,
    rating: 4.6,
    userRatingCount: 47,
    editorialSummary: null,
    reviewPublishTimes: [recent],
    attributesPresent: false,
    attributeLabels: [],
    pureServiceAreaBusiness: true
  };
}
var COMPETITOR_SEEDS = [
  { name: "South Shore Pipe Co.", rating: 4.8, reviewCount: 126, dLat: 0.012, dLng: 8e-3, category: "Plumber" },
  { name: "Valley Isle Rooter", rating: 4.4, reviewCount: 89, dLat: -0.015, dLng: 0.02, category: "Plumber" },
  { name: "Kihei Leak and Drain", rating: 4.1, reviewCount: 34, dLat: 8e-3, dLng: -0.018, category: "Plumber" }
];
function buildSampleReport(args) {
  const now = new Date(args.createdAt);
  const business = samplePlace(now);
  const score = scorePlace(business, now, args.agencyName);
  const points = buildGrid(business.latitude ?? 0, business.longitude ?? 0, args.gridSize, args.radiusMiles);
  const keywordReports = args.keywords.map((keyword, keywordIndex) => {
    const grid = points.map((point) => {
      const displayRank = sampleDisplayRank(point.row, point.col, args.gridSize, keywordIndex);
      const rank = displayRank === "20+" ? null : Number(displayRank);
      return { ...point, rank, displayRank };
    });
    const summary = summarizeRanks(grid);
    return {
      keyword,
      competitors: sampleCompetitors(business, keywordIndex),
      grid,
      averageRank: summary.averageRank,
      averageRankLabel: summary.averageRankLabel,
      pointsChecked: grid.length,
      pointsFailed: summary.pointsFailed
    };
  });
  const category = business.primaryTypeDisplayName || "plumber";
  return {
    id: args.id,
    createdAt: args.createdAt,
    mode: "sample",
    variant: "A",
    assistantBrief: null,
    business,
    keywords: args.keywords,
    score,
    keywordReports,
    locationNote: null,
    aiPrompt: buildAiPrompt(category, business.town),
    ai: [],
    bookingUrl: args.bookingUrl || null,
    agencyName: args.agencyName,
    usage: {
      placeDetailsEnterpriseAtmosphere: 0,
      textSearchEnterprise: 0,
      textSearchIdsOnly: 0,
      estimatedUsdAtListPrice: 0,
      note: "Sample mode does not call Google. A live audit at this grid size is priced in the README."
    },
    grid: { size: args.gridSize, radiusMiles: args.radiusMiles, searchRadiusMeters: args.searchRadiusMeters }
  };
}
function sampleDisplayRank(row, col, size, keywordIndex) {
  const center = (size - 1) / 2;
  const distance = Math.max(Math.abs(row - center), Math.abs(col - center)) + keywordIndex;
  if (distance <= 0) return "2";
  if (distance === 1) return "7";
  return "20+";
}
function sampleCompetitors(business, keywordIndex) {
  const lat = business.latitude ?? 0;
  const lng = business.longitude ?? 0;
  const seeds = keywordIndex % 2 === 0 ? COMPETITOR_SEEDS : [...COMPETITOR_SEEDS].reverse();
  return seeds.map((seed, index) => ({
    id: `sample:competitor-${keywordIndex}-${index}`,
    name: seed.name,
    address: "Kihei, HI \xB7 Sample",
    rating: seed.rating,
    reviewCount: seed.reviewCount + keywordIndex * 3,
    latitude: Math.round((lat + seed.dLat) * 1e5) / 1e5,
    longitude: Math.round((lng + seed.dLng) * 1e5) / 1e5,
    mapsUri: null,
    category: seed.category
  }));
}

// server/ai-visibility/render-report.ts
var SAMPLE_GOOGLE_ID = "sample";
var SAMPLE_CHATGPT_ID = "sample-chatgpt";
async function loadReport(id, env = process.env) {
  if (id === SAMPLE_GOOGLE_ID) return sampleGoogle(env);
  if (id === SAMPLE_CHATGPT_ID) return sampleChatGpt(env);
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) return null;
  return getStore().getReport(id);
}
function sampleGoogle(env) {
  const brand = getBrand(env);
  const settings = auditSettings(env);
  const createdAt = "2026-12-06T18:00:00.000Z";
  return buildSampleReport({
    id: SAMPLE_GOOGLE_ID,
    createdAt,
    keywords: ["plumber Kihei"],
    agencyName: brand.name || "AI Visibility Check",
    bookingUrl: brand.bookingUrl || null,
    gridSize: settings.gridSize,
    radiusMiles: settings.radiusMiles,
    searchRadiusMeters: settings.searchRadiusMeters
  });
}
function sampleChatGpt(env) {
  const report = sampleGoogle(env);
  report.id = SAMPLE_CHATGPT_ID;
  report.variant = "B";
  report.keywordReports = [];
  report.assistantBrief = sampleAssistantBrief(report.business, "plumber", report.createdAt);
  report.locationNote = "Sample mode. ChatGPT was not called. The reply below is an illustration.";
  return report;
}
function renderReportHtml(report, env = process.env) {
  const brand = getBrand(env);
  const name = brand.name || report.agencyName || "AI Visibility Check";
  const navy = cssColor(brand.color, "#0B0B0B");
  const teal = cssColor(brand.accent, "#FFD400");
  const ink = cssColor(brand.ink, "#0B0B0B");
  const salt = cssColor(brand.salt, "#F5F3EE");
  const title = report.variant === "B" ? `What ChatGPT says about ${report.business.name}` : `How Google sees ${report.business.name}`;
  const jsonLd = reportJsonLd(report, title);
  const body = report.variant === "B" ? renderChatGpt(report) : renderGoogle(report);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(metaDescription(report))}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Schibsted+Grotesk:wght@400;600;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
  :root { --navy:${navy}; --teal:${teal}; --ink:${ink}; --salt:${salt}; --cream:${salt}; --line:#DDD8CE; --muted:#3A3834; }
  * { box-sizing: border-box; }
  html, body { margin: 0; overflow-x: clip; background: var(--salt); color: var(--ink); font-family: "Schibsted Grotesk", Inter, system-ui, sans-serif; }
  a { color: inherit; }
  .tape { height: 12px; background: repeating-linear-gradient(-45deg, var(--navy) 0 10px, var(--teal) 10px 20px); }
  header.bar { background: var(--navy); color: var(--salt); }
  header.bar .in, main { width: min(960px, calc(100% - 32px)); margin: 0 auto; }
  header.bar .in { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0; flex-wrap: wrap; }
  header.bar button { max-width: 100%; white-space: normal; line-height: 1.2; }
  .brand { font-family: "Bebas Neue", Impact, sans-serif; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; color: var(--salt); font-size: 28px; }
  h1, h2 { font-family: "Bebas Neue", Impact, sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: .02em; line-height: .92; margin: 0; }
  h1 { font-size: clamp(40px, 8vw, 76px); }
  h2 { font-size: clamp(26px, 4vw, 40px); margin: 28px 0 8px; }
  .hero { background: var(--navy); color: var(--salt); padding: 28px 0 40px; position: relative; }
  .hero p { color: #E7E2D8; max-width: 640px; }
  .banner { background: var(--salt); color: var(--ink); border-top: 4px solid var(--teal); border-bottom: 4px solid var(--navy); padding: 12px 16px; }
  .score { display: inline-block; font-family: "Bebas Neue", Impact, sans-serif; font-size: 84px; line-height: .85; background: var(--teal); color: var(--ink); padding: 8px 14px 2px; }
  .grid { display: grid; gap: 12px; }
  .facts { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
  .card, .fact { background: #fff; border: 1px solid var(--line); padding: 14px; overflow-wrap: anywhere; }
  .eyebrow { font-size: 12px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .hero .eyebrow { color: var(--teal); }
  .pass { color: #14532D; } .fail { color: #7F1D1D; }
  .heat { display: grid; gap: 4px; width: min(100%, 320px); margin: 12px auto; }
  .cell { aspect-ratio: 1; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: var(--ink); }
  ol { padding-left: 18px; }
  footer { padding: 28px 0 48px; color: var(--muted); font-size: 14px; }
  button:focus-visible, a:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
  @media (max-width: 640px) { header.bar .in, main { width: min(960px, calc(100% - 24px)); } .score { font-size: 64px; } }
  @media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
</style>
</head>
<body>
<div class="tape" aria-hidden="true"></div>
<header class="bar"><div class="in">
  <a class="brand" href="/">${esc(name)}</a>
  <button type="button" data-ai-visibility-open style="background:var(--teal);color:var(--ink);border:0;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:12px 14px;cursor:pointer;font-family:inherit;">See your AI Visibility Report</button>
</div></header>
<section class="hero"><div class="in" style="width:min(960px, calc(100% - 32px));margin:0 auto;">
  <p class="eyebrow">${report.variant === "B" ? "ChatGPT report" : "Google listing report"} \xB7 ${esc(report.mode === "sample" ? "Sample" : "Live")}</p>
  <h1>${esc(report.business.name)}</h1>
  <p>${esc(report.business.formattedAddress || report.business.town || "")}</p>
</div></section>
<main>
  ${report.mode === "sample" ? `<p class="banner"><strong>Sample.</strong> ${esc(report.locationNote || "This page is a preview layout. It is not a live lookup, and it does not promise a ranking.")}</p>` : ""}
  ${body}
  <footer>
    <p>${esc(name)} did not email or text this report. ${esc(report.score.disclaimer)}</p>
    ${brand.bookingUrl ? `<p><a href="${esc(brand.bookingUrl)}">Book a call</a></p>` : ""}
    <p><a href="/llms.txt">llms.txt</a></p>
  </footer>
</main>
<script src="/ai-visibility-check.js" defer></script>
</body>
</html>`;
}
function renderGoogle(report) {
  const checks = report.score.checks.map((item) => checkCard(item)).join("");
  const keywords = report.keywordReports.map((item) => keywordBlock(item, report.grid.size)).join("");
  return `
    <p class="eyebrow">Checklist score</p>
    <p class="score">${report.score.percent}</p>
    <p>${esc(report.score.disclaimer)}</p>
    <h2>What we could read</h2>
    <div class="grid facts">
      ${fact("Phone", report.business.nationalPhoneNumber || "Not listed")}
      ${fact("Website", report.business.websiteUri || "Not listed")}
      ${fact("Rating", report.business.rating == null ? "Not listed" : `${report.business.rating.toFixed(1)} stars`)}
      ${fact("Reviews", report.business.userRatingCount == null ? "Not listed" : String(report.business.userRatingCount))}
      ${fact("Status", report.business.businessStatus || "Not listed")}
    </div>
    <h2>Pass and fail</h2>
    <div class="grid">${checks}</div>
    ${keywords}
    <p>Positions come from Google Places Text Search. They are not an official Google rank, and they do not promise a ranking.</p>
  `;
}
function renderChatGpt(report) {
  const brief = report.assistantBrief;
  return `
    ${brief ? chatBlock(brief, report.business.name) : `<p>No ChatGPT reply was stored on this report.</p>`}
    <h2>Public listing, for comparison</h2>
    <p>This block is the public listing we could read. It is not a ranking.</p>
    <div class="grid facts">
      ${fact("Name", report.business.name)}
      ${fact("Area", report.business.town || "Not listed")}
      ${fact("Phone", report.business.nationalPhoneNumber || "Not on the listing")}
      ${fact("Website", report.business.websiteUri || "Not on the listing")}
    </div>
  `;
}
function chatBlock(brief, businessName) {
  const asked = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "Pacific/Honolulu" }).format(new Date(brief.askedOn));
  const who = brief.provider === "openai" && !brief.sample ? "ChatGPT" : "a sample illustration";
  const answers = brief.questions.map((item) => `<article class="card"><h2 style="font-size:22px">${esc(item.question)}</h2><p>${esc(item.answer)}</p></article>`).join("");
  const compared = brief.comparisons.map((item) => `<div class="fact"><p class="eyebrow">${esc(item.label)}</p><p><strong>${esc(item.status)}</strong></p><p>${esc(item.listing || "Nothing public to compare.")}</p></div>`).join("");
  return `
    <p class="eyebrow">${brief.sample ? "Sample illustration" : "ChatGPT"}</p>
    <h2>What ChatGPT said about ${esc(businessName)}</h2>
    <p>Asked ${esc(asked)} (Hawaii time) of ${esc(who)}. <strong>Answers vary.</strong> This is one reply. It does not promise a ranking, and it does not promise that ChatGPT will recommend the business.</p>
    ${brief.sample ? `<p>ChatGPT was not called. Set OPENAI_API_KEY to store a real reply.</p>` : `<p>Model ${esc(brief.model || "ChatGPT")}.</p>`}
    <div class="grid">${answers}</div>
    <h2>Did the reply mention the public listing?</h2>
    <div class="grid facts">${compared}</div>
  `;
}
function checkCard(item) {
  return `<article class="card"><p class="eyebrow ${item.status}">${esc(item.status)} \xB7 ${item.weight} pts</p><h2 style="font-size:22px">${esc(item.title)}</h2><p>${esc(item.result)}</p><p>${esc(item.fix)}</p></article>`;
}
function keywordBlock(item, size) {
  const competitors = item.competitors.map((competitor) => `<li><strong>${esc(competitor.name)}</strong> \u2014 ${competitor.rating == null ? "no rating" : `${competitor.rating.toFixed(1)} stars`}</li>`).join("");
  const cells = item.grid.map((point) => {
    const tone = point.displayRank === "20+" || point.displayRank === "\u2014" ? "#E7E2D8" : "#FFD400";
    return `<div class="cell" style="background:${tone}">${esc(point.displayRank)}</div>`;
  }).join("");
  return `
    <h2>${esc(item.keyword)}</h2>
    <p>Average position ${esc(item.averageRankLabel)}. This is a Places snapshot, not a promise about the map pack.</p>
    <ol>${competitors}</ol>
    <div class="heat" style="grid-template-columns:repeat(${size}, minmax(0, 1fr))">${cells}</div>
  `;
}
function fact(label, value) {
  return `<div class="fact"><p class="eyebrow">${esc(label)}</p><p>${esc(value)}</p></div>`;
}
function metaDescription(report) {
  if (report.variant === "B") {
    return `One ChatGPT reply about ${report.business.name}, dated. Answers vary. This does not promise a ranking.`;
  }
  return `A public Google listing checklist for ${report.business.name}. It is not a Google score and it does not promise a ranking.`;
}
function reportJsonLd(report, title) {
  const answer = report.assistantBrief?.questions.map((item) => `${item.question} ${item.answer}`).join("\n\n") || report.score.disclaimer;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    datePublished: report.createdAt,
    about: { "@type": "LocalBusiness", name: report.business.name, address: report.business.formattedAddress || void 0 },
    articleBody: report.variant === "B" ? `${answer}

Answers vary. This does not promise a ranking.` : report.score.disclaimer
  };
}
function cssColor(value, fallback) {
  return /^#[0-9A-Fa-f]{3,8}$/.test(value) ? value : fallback;
}
function esc(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

// server/ai-visibility/http.ts
loadLocalEnv();
function loadLocalEnv() {
  for (const name of [".env", ".env.local"]) {
    const file = path2.resolve(process.cwd(), name);
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  }
}
async function reportPage(id, env = process.env) {
  const report = await loadReport(id, env);
  if (!report) return { status: 404, html: renderMissing() };
  return { status: 200, html: renderReportHtml(report, env) };
}
function renderMissing() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Report not found</title></head><body style="font-family:Inter,system-ui,sans-serif;padding:24px"><h1>That report is not on this server.</h1><p><a href="/">Back to the site</a></p></body></html>`;
}

// api/handlers/report.ts
async function handler(req, res) {
  const id = String(req.query?.id || "");
  const page = await reportPage(id);
  res.status(page.status);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", page.status === 200 && (id === "sample" || id === "sample-chatgpt") ? "public, max-age=300" : "no-store");
  res.send(page.html);
}
export {
  handler as default
};
