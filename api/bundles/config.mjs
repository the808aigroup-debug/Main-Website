// server/ai-visibility/http.ts
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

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
function isDemoMode(env = process.env) {
  if (env.DEMO_MODE === "true") return true;
  return !env.GOOGLE_PLACES_API_KEY?.trim();
}

// server/ai-visibility/sms-consent.ts
function smsConsentText(env = process.env) {
  const custom = env.SMS_CONSENT_TEXT?.trim();
  if (custom) return custom;
  const brand = getBrand(env);
  return consentSentence(brand.legalName || brand.name);
}

// server/ai-visibility/ai.ts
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

// server/ai-visibility/http.ts
loadLocalEnv();
function loadLocalEnv() {
  for (const name of [".env", ".env.local"]) {
    const file = path.resolve(process.cwd(), name);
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
function publicConfig(env = process.env) {
  const config = publicBrand(env, { demo: isDemoMode(env), consentText: smsConsentText(env) });
  return {
    ...config,
    agencyName: config.name
  };
}

// api/handlers/config.ts
function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  return res.status(200).json(publicConfig());
}
export {
  handler as default
};
