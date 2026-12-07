// server/ai-visibility/http.ts
import { existsSync, readFileSync } from "node:fs";
import path2 from "node:path";

// server/ai-visibility/places.ts
var HAWAII_BIAS = {
  rectangle: {
    low: { latitude: 18.91, longitude: -160.25 },
    high: { latitude: 22.24, longitude: -154.8 }
  }
};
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
var RANK_FIELD_MASK = "places.id";
var BOOLEAN_ATTRIBUTES = {
  outdoorSeating: "Outdoor seating",
  liveMusic: "Live music",
  takeout: "Takeout",
  delivery: "Delivery",
  dineIn: "Dine-in",
  curbsidePickup: "Curbside pickup",
  reservable: "Reservations",
  restroom: "Restroom",
  goodForChildren: "Good for children",
  goodForGroups: "Good for groups",
  allowsDogs: "Dogs allowed",
  menuForChildren: "Kids menu",
  goodForWatchingSports: "Good for watching sports"
};
var OPTION_ATTRIBUTES = {
  paymentOptions: "Payment options",
  accessibilityOptions: "Accessibility",
  parkingOptions: "Parking"
};
var PHOTO_API_MAX = 10;
function createPlacesClient(apiKey, fetchImpl = fetch) {
  return {
    autocomplete(input, sessionToken) {
      return placesFetch(apiKey, fetchImpl, "places:autocomplete", {
        method: "POST",
        body: {
          input,
          sessionToken,
          languageCode: "en",
          regionCode: "us",
          includedRegionCodes: ["us"],
          locationBias: HAWAII_BIAS
        }
      }).then(parseAutocomplete);
    },
    getDetails(placeId, sessionToken) {
      const query = sessionToken ? `?sessionToken=${encodeURIComponent(sessionToken)}` : "";
      return placesFetch(apiKey, fetchImpl, `places/${encodeURIComponent(placeId)}${query}`, {
        method: "GET",
        fieldMask: DETAILS_FIELD_MASK
      }).then(parsePlace);
    },
    searchCompetitors(query, latitude, longitude, radiusMeters) {
      return placesFetch(apiKey, fetchImpl, "places:searchText", {
        method: "POST",
        fieldMask: COMPETITOR_FIELD_MASK,
        body: searchBody(query, latitude, longitude, radiusMeters, 10)
      }).then(parseCompetitors);
    },
    searchIds(query, latitude, longitude, radiusMeters) {
      return placesFetch(apiKey, fetchImpl, "places:searchText", {
        method: "POST",
        fieldMask: RANK_FIELD_MASK,
        body: searchBody(query, latitude, longitude, radiusMeters, 20)
      }).then(parseIds);
    },
    findPlaces(query) {
      return placesFetch(apiKey, fetchImpl, "places:searchText", {
        method: "POST",
        fieldMask: COMPETITOR_FIELD_MASK,
        body: {
          textQuery: query,
          pageSize: 5,
          languageCode: "en",
          regionCode: "us",
          locationBias: HAWAII_BIAS
        }
      }).then(parseCompetitors);
    }
  };
}
function searchBody(textQuery, latitude, longitude, radiusMeters, pageSize) {
  return {
    textQuery,
    pageSize,
    languageCode: "en",
    regionCode: "us",
    rankPreference: "RELEVANCE",
    locationBias: {
      circle: {
        center: { latitude, longitude },
        radius: radiusMeters
      }
    }
  };
}
async function placesFetch(apiKey, fetchImpl, path3, options) {
  const headers = {
    "X-Goog-Api-Key": apiKey,
    "Content-Type": "application/json"
  };
  if (options.fieldMask) headers["X-Goog-FieldMask"] = options.fieldMask;
  const response = await fetchImpl(`https://places.googleapis.com/v1/${path3}`, {
    method: options.method,
    headers,
    body: options.body ? JSON.stringify(options.body) : void 0,
    signal: AbortSignal.timeout(2e4)
  });
  const text2 = await response.text();
  if (!response.ok) {
    throw new Error(safePlacesError(response.status, text2, apiKey));
  }
  if (!text2) return {};
  try {
    return JSON.parse(text2);
  } catch {
    throw new Error(`Google Places returned ${response.status} with a body we could not read.`);
  }
}
function safePlacesError(status, body, apiKey) {
  const cleaned = apiKey ? body.replaceAll(apiKey, "[redacted]") : body;
  const compact = cleaned.replace(/\s+/g, " ").slice(0, 180);
  return `Google Places returned ${status}. ${compact}`;
}
function parseAutocomplete(data) {
  const suggestions = asRecord(data).suggestions;
  if (!Array.isArray(suggestions)) return [];
  const out = [];
  for (const item of suggestions) {
    const prediction = asRecord(asRecord(item).placePrediction);
    const placeId = stringField(prediction.placeId);
    const structured = asRecord(prediction.structuredFormat);
    const name = stringField(asRecord(structured.mainText).text) || stringField(asRecord(prediction.text).text);
    const address = stringField(asRecord(structured.secondaryText).text) ?? "";
    if (!placeId || !name) continue;
    out.push({ placeId, name, address, sample: false });
  }
  return out.slice(0, 6);
}
function parsePlace(data) {
  const raw = asRecord(data);
  const id = stringField(raw.id);
  const name = stringField(asRecord(raw.displayName).text);
  if (!id || !name) {
    throw new Error("Google Places did not return a name for that listing.");
  }
  const location = asRecord(raw.location);
  const latitude = numberField(location.latitude);
  const longitude = numberField(location.longitude);
  const hours = asRecord(raw.regularOpeningHours);
  const weekdayDescriptions = stringList(hours.weekdayDescriptions);
  const periods = Array.isArray(hours.periods) ? hours.periods : [];
  const photos = Array.isArray(raw.photos) ? raw.photos : [];
  const reviews = Array.isArray(raw.reviews) ? raw.reviews : [];
  const reviewPublishTimes = reviews.map((review) => stringField(asRecord(review).publishTime)).filter((value) => Boolean(value));
  const types = stringList(raw.types);
  const attributes = readAttributes(raw);
  return {
    id,
    name,
    formattedAddress: stringField(raw.formattedAddress),
    town: townFromComponents(raw.addressComponents),
    latitude,
    longitude,
    googleMapsUri: stringField(raw.googleMapsUri),
    businessStatus: stringField(raw.businessStatus),
    primaryType: stringField(raw.primaryType),
    primaryTypeDisplayName: stringField(asRecord(raw.primaryTypeDisplayName).text),
    types,
    photoCount: photos.length,
    photoCountCapped: photos.length >= PHOTO_API_MAX,
    nationalPhoneNumber: stringField(raw.nationalPhoneNumber),
    internationalPhoneNumber: stringField(raw.internationalPhoneNumber),
    websiteUri: stringField(raw.websiteUri),
    weekdayDescriptions,
    hasHours: weekdayDescriptions.length > 0 || periods.length > 0,
    rating: numberField(raw.rating),
    userRatingCount: numberField(raw.userRatingCount),
    editorialSummary: stringField(asRecord(raw.editorialSummary).text),
    reviewPublishTimes,
    attributesPresent: attributes.present,
    attributeLabels: attributes.labels,
    pureServiceAreaBusiness: raw.pureServiceAreaBusiness === true
  };
}
function parseCompetitors(data) {
  const places = asRecord(data).places;
  if (!Array.isArray(places)) return [];
  return places.flatMap((item) => {
    const raw = asRecord(item);
    const id = stringField(raw.id);
    const name = stringField(asRecord(raw.displayName).text);
    if (!id || !name) return [];
    const location = asRecord(raw.location);
    return [
      {
        id,
        name,
        address: stringField(raw.formattedAddress),
        rating: numberField(raw.rating),
        reviewCount: numberField(raw.userRatingCount),
        latitude: numberField(location.latitude),
        longitude: numberField(location.longitude),
        mapsUri: stringField(raw.googleMapsUri),
        category: stringField(asRecord(raw.primaryTypeDisplayName).text)
      }
    ];
  });
}
function parseIds(data) {
  const places = asRecord(data).places;
  if (!Array.isArray(places)) return [];
  return places.map((item) => stringField(asRecord(item).id)).filter((id) => Boolean(id));
}
function readAttributes(raw) {
  const labels = [];
  let present = false;
  for (const [key, label] of Object.entries(BOOLEAN_ATTRIBUTES)) {
    if (typeof raw[key] === "boolean") {
      present = true;
      if (raw[key] === true) labels.push(label);
    }
  }
  for (const [key, label] of Object.entries(OPTION_ATTRIBUTES)) {
    const value = raw[key];
    if (value && typeof value === "object" && Object.values(value).some((item) => typeof item === "boolean")) {
      present = true;
      if (Object.values(value).some((item) => item === true)) labels.push(label);
    }
  }
  return { present, labels };
}
function townFromComponents(value) {
  if (!Array.isArray(value)) return null;
  const preferred = ["locality", "sublocality", "administrative_area_level_2"];
  for (const type of preferred) {
    for (const component of value) {
      const record = asRecord(component);
      const types = stringList(record.types);
      if (types.includes(type)) {
        return stringField(record.longText) || stringField(record.shortText);
      }
    }
  }
  return null;
}
function asRecord(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  return {};
}
function stringField(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
function numberField(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function stringList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string" && item.length > 0);
}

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
function serviceAreas(env = process.env) {
  return areasFromEnv(env);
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
function runAiChecks(args) {
  const prompt = buildAiPrompt(args.category, args.town);
  if (args.sample) {
    return Promise.resolve({ prompt, checks: sampleAiChecks() });
  }
  if (args.env.AI_VISIBILITY_ENABLED === "false") {
    return Promise.resolve({
      prompt,
      checks: PROVIDERS.map((provider) => notChecked(provider, "Not checked. AI visibility is turned off."))
    });
  }
  const fetchImpl = args.fetchImpl ?? fetch;
  return Promise.all(
    PROVIDERS.map(async (provider) => {
      const apiKey = args.env[provider.envKey]?.trim();
      if (!apiKey) return notChecked(provider, "Not checked. No API key is set for this platform.");
      const model = args.env[provider.modelKey]?.trim() || provider.defaultModel;
      try {
        const answer = await provider.ask(prompt, apiKey, model, fetchImpl);
        const found = businessNamedIn(answer, args.businessName);
        return {
          provider: provider.id,
          label: provider.label,
          status: found ? "found" : "not_found",
          sample: false,
          detail: found ? "This reply named the business. Models answer differently each time, so this is one snapshot." : "This reply did not name the business. That is not a ranking, and another reply might differ."
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "The request failed.";
        return {
          provider: provider.id,
          label: provider.label,
          status: "error",
          sample: false,
          detail: `Not checked. The request failed: ${message.replace(apiKey, "[redacted]").slice(0, 180)}`
        };
      }
    })
  ).then((checks) => ({ prompt, checks }));
}
function notChecked(provider, detail) {
  return { provider: provider.id, label: provider.label, status: "not_checked", detail, sample: false };
}
function sampleAiChecks() {
  return [
    {
      provider: "openai",
      label: "ChatGPT",
      status: "found",
      sample: true,
      detail: "Sample illustration. No model was called. A live audit marks Found only when that reply names the business."
    },
    {
      provider: "anthropic",
      label: "Claude",
      status: "not_found",
      sample: true,
      detail: "Sample illustration. No model was called."
    },
    {
      provider: "gemini",
      label: "Gemini",
      status: "not_checked",
      sample: true,
      detail: "Sample illustration of the not-checked state. A live audit uses this when no API key is set."
    },
    {
      provider: "perplexity",
      label: "Perplexity",
      status: "not_found",
      sample: true,
      detail: "Sample illustration. No model was called."
    },
    {
      provider: "xai",
      label: "Grok",
      status: "found",
      sample: true,
      detail: "Sample illustration. No model was called."
    }
  ];
}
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
    const text2 = payload?.choices?.[0]?.message?.content;
    if (typeof text2 !== "string" || text2.trim().length === 0) {
      throw new Error("The model returned an empty reply.");
    }
    return text2;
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
  const text2 = block && block.type === "text" ? block.text?.trim() : "";
  if (!text2) throw new Error("The model returned an empty reply.");
  return text2;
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
  const text2 = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("\n");
  if (!text2 || text2.trim().length === 0) throw new Error("The model returned an empty reply.");
  return text2;
}
async function readJson(response, apiKey) {
  const text2 = await response.text();
  const cleaned = text2.replaceAll(apiKey, "[redacted]");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}. ${cleaned.replace(/\s+/g, " ").slice(0, 160)}`);
  }
  try {
    return JSON.parse(text2);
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
function planUsage(keywordCount, gridSize, maxCalls) {
  const empty = {
    keywordCount,
    gridSize,
    placeDetails: 0,
    textSearchEnterprise: 0,
    textSearchIdsOnly: 0,
    totalCalls: 0,
    estimatedUsdAtListPrice: 0
  };
  if (!Number.isInteger(keywordCount) || keywordCount < 1 || keywordCount > 3) {
    return { ok: false, reason: "Use 1 to 3 keywords.", ...empty };
  }
  if (gridSize !== 3 && gridSize !== 5 && gridSize !== 7) {
    return { ok: false, reason: "Grid size must be 3, 5, or 7.", ...empty };
  }
  const placeDetails = 1;
  const textSearchEnterprise = keywordCount;
  const textSearchIdsOnly = keywordCount * gridSize * gridSize;
  const totalCalls = placeDetails + textSearchEnterprise + textSearchIdsOnly;
  const estimatedUsdAtListPrice = roundUsd(
    placeDetails * LIST_PRICES_USD.placeDetailsEnterpriseAtmosphere + textSearchEnterprise * LIST_PRICES_USD.textSearchEnterprise + textSearchIdsOnly * LIST_PRICES_USD.textSearchIdsOnly
  );
  if (totalCalls > maxCalls) {
    return {
      ok: false,
      reason: `This audit would make ${totalCalls} Places calls, above the cap of ${maxCalls}. Lower the grid size or the keyword count.`,
      keywordCount,
      gridSize,
      placeDetails,
      textSearchEnterprise,
      textSearchIdsOnly,
      totalCalls,
      estimatedUsdAtListPrice
    };
  }
  return {
    ok: true,
    reason: null,
    keywordCount,
    gridSize,
    placeDetails,
    textSearchEnterprise,
    textSearchIdsOnly,
    totalCalls,
    estimatedUsdAtListPrice
  };
}
function roundUsd(value) {
  return Math.round(value * 1e3) / 1e3;
}
var COST_NOTE = "List price above Google's free monthly caps, from the Maps Platform pricing page: Place Details Enterprise + Atmosphere is $25 per 1,000, Text Search Enterprise is $35 per 1,000, and Text Search Essentials (IDs Only) is $0. Rank-grid calls use the IDs Only mask so they stay on the free SKU. The first 1,000 Enterprise calls of each SKU each month are $0.";

// server/ai-visibility/assistant-brief.ts
function servicePhrase(keyword, town) {
  const escaped = town.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let text2 = escaped ? keyword.replace(new RegExp(`\\b${escaped}\\b`, "ig"), " ") : keyword;
  text2 = text2.replace(/\b(hawaii|hi)\b/gi, " ").replace(/\s+/g, " ").trim().replace(/^(in|for)\s+/i, "").replace(/\s+(in|for)$/i, "").trim();
  return text2 || "local business";
}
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
async function runAssistantBrief(args) {
  const town = args.place.town || "Hawaii";
  const questions = assistantQuestions(args.place.name, town, args.service);
  if (args.sample) return sampleAssistantBrief(args.place, args.service, args.askedOn);
  const provider = selectProvider(args.env, args.fetchImpl ?? fetch, args.openaiOnly === true);
  if (!provider) {
    const brief = sampleAssistantBrief(args.place, args.service, args.askedOn);
    console.info("[assistant-brief]", JSON.stringify({ provider: "sample", model: null, promptTokens: null, completionTokens: null }));
    return brief;
  }
  const prompt = [
    "Answer the two questions from what you already know. If you do not know a phone number, website, or hours, say you do not know. Do not invent those details. Do not promise that any business will be recommended.",
    "",
    `1. ${questions.known}`,
    `2. ${questions.recommend}`,
    "",
    "Start each answer with its number."
  ].join("\n");
  try {
    const result = await provider.complete(prompt);
    console.info(
      "[assistant-brief]",
      JSON.stringify({
        provider: provider.id,
        model: result.model,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens
      })
    );
    return {
      sample: false,
      provider: provider.id,
      model: result.model,
      promptTokens: result.promptTokens,
      completionTokens: result.completionTokens,
      askedOn: args.askedOn,
      questions: splitAnswers(result.text, questions),
      comparisons: compareAnswerToListing(result.text, args.place, args.service)
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The request failed.";
    console.info("[assistant-brief]", JSON.stringify({ provider: provider.id, model: provider.model, error: message.slice(0, 160) }));
    return {
      sample: false,
      provider: provider.id,
      model: provider.model,
      promptTokens: null,
      completionTokens: null,
      askedOn: args.askedOn,
      questions: [
        { question: questions.known, answer: "This assistant did not answer. No result was invented." },
        { question: questions.recommend, answer: "This assistant did not answer. No result was invented." }
      ],
      comparisons: compareAnswerToListing("", args.place, args.service)
    };
  }
}
function selectProvider(env, fetchImpl, openaiOnly = false) {
  const openai = env.OPENAI_API_KEY?.trim();
  if (openai) {
    const model = env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return { id: "openai", model, complete: (prompt) => completeChat("https://api.openai.com/v1/chat/completions", openai, model, prompt, fetchImpl) };
  }
  if (openaiOnly) return null;
  const xai = env.XAI_API_KEY?.trim();
  if (xai) {
    const model = env.XAI_MODEL?.trim() || "grok-3";
    return { id: "xai", model, complete: (prompt) => completeChat("https://api.x.ai/v1/chat/completions", xai, model, prompt, fetchImpl) };
  }
  return null;
}
async function completeChat(url, apiKey, model, prompt, fetchImpl) {
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }]
    }),
    signal: AbortSignal.timeout(25e3)
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`HTTP ${response.status}. ${raw.replaceAll(apiKey, "[redacted]").slice(0, 160)}`);
  const payload = JSON.parse(raw);
  const text2 = payload.choices?.[0]?.message?.content?.trim() || "";
  if (!text2) throw new Error("The model returned an empty reply.");
  return {
    text: text2,
    model: payload.model || model,
    promptTokens: typeof payload.usage?.prompt_tokens === "number" ? payload.usage.prompt_tokens : null,
    completionTokens: typeof payload.usage?.completion_tokens === "number" ? payload.usage.completion_tokens : null
  };
}
function splitAnswers(text2, questions) {
  const second = text2.search(/(?:^|\n)\s*2[\).\s]/);
  if (second > 0) {
    return [
      { question: questions.known, answer: text2.slice(0, second).trim() },
      { question: questions.recommend, answer: text2.slice(second).trim() }
    ];
  }
  return [
    { question: questions.known, answer: text2 },
    { question: questions.recommend, answer: text2 }
  ];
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
function positionOf(placeId, orderedIds) {
  const index = orderedIds.findIndex((id) => id === placeId);
  if (index === -1 || index >= 20) return { rank: null, display: "20+" };
  return { rank: index + 1, display: String(index + 1) };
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

// server/ai-visibility/integrations.ts
var OFFER_TAG = "offer-ai-visibility";
var SMS_TAG = "sms-consent";
function ghlTags(smsConsent) {
  return smsConsent ? [OFFER_TAG, SMS_TAG] : [OFFER_TAG];
}
function toE164(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (phone.trim().startsWith("+") && digits.length > 0) return `+${digits}`;
  return phone.trim();
}
function buildAiVisibilityPayload(args) {
  const customFields = [];
  if (args.reportUrlFieldKey) customFields.push({ id: args.reportUrlFieldKey, field_value: args.reportUrl });
  if (args.scoreFieldKey) customFields.push({ id: args.scoreFieldKey, field_value: String(args.score) });
  if (args.variantFieldKey && args.variant) customFields.push({ id: args.variantFieldKey, field_value: args.variant });
  const payload = {
    firstName: args.lead.firstName.trim(),
    email: args.lead.email.trim(),
    companyName: args.lead.businessName.trim(),
    locationId: args.locationId,
    source: "AI Visibility Check",
    customFields
  };
  const phone = args.lead.phone.trim();
  if (phone) payload.phone = toE164(phone);
  return payload;
}
function reportPublicUrl(env, origin, reportId) {
  const configured = (env.APP_BASE_URL || env.NEXT_PUBLIC_APP_URL || origin || "").trim().replace(/\/$/, "");
  return configured ? `${configured}/report/${reportId}` : `/report/${reportId}`;
}
var GHL_BASE = "https://services.leadconnectorhq.com";
function ghlToken(env) {
  return env.GHL_API_TOKEN?.trim() || env.GHL_PRIVATE_TOKEN?.trim() || "";
}
function ghlUpsertEnabled(env) {
  if (env.GHL_DRY_RUN === "true" || env.GHL_DRY_RUN === "1") return false;
  if (env.GHL_LIVE_UPSERT !== "true") return false;
  return Boolean(ghlToken(env) && env.GHL_LOCATION_ID?.trim());
}
async function pushAiVisibilityContact(args) {
  const token = ghlToken(args.env);
  const locationId = args.env.GHL_LOCATION_ID?.trim() || "";
  const tags = ghlTags(args.lead.smsConsent);
  const payload = buildAiVisibilityPayload({
    lead: args.lead,
    locationId,
    reportUrl: args.reportUrl,
    score: args.score,
    reportUrlFieldKey: args.env.GHL_FIELD_REPORT_URL?.trim(),
    scoreFieldKey: args.env.GHL_FIELD_SCORE?.trim(),
    variant: args.variant,
    variantFieldKey: args.env.GHL_FIELD_VARIANT?.trim()
  });
  if (!ghlUpsertEnabled(args.env)) {
    console.info("[ghl] dry-run", JSON.stringify({ upsert: payload, tags }));
    const detail = token && locationId ? "GHL live upsert is off on this demo. Set GHL_LIVE_UPSERT=true to send, and do not set GHL_DRY_RUN." : "GHL_API_TOKEN or GHL_LOCATION_ID is not set, so the contact was not sent.";
    return { status: "dry-run", detail };
  }
  const fetchImpl = args.fetchImpl ?? fetch;
  try {
    const upsert = await ghlPost(fetchImpl, token, "/contacts/upsert", payload);
    if (!upsert.ok) return { status: "error", detail: upsert.detail };
    const contactId = contactIdFrom(upsert.data);
    if (!contactId) return { status: "error", detail: "GoHighLevel upsert returned no contact id." };
    const tagged = await ghlPost(fetchImpl, token, `/contacts/${contactId}/tags`, { tags });
    if (!tagged.ok) return { status: "error", detail: tagged.detail };
    const note = await ghlPost(fetchImpl, token, `/contacts/${contactId}/notes`, {
      body: contactNote(args)
    });
    if (!note.ok) return { status: "error", detail: note.detail };
    const missing = [
      args.env.GHL_FIELD_REPORT_URL?.trim() ? "" : "GHL_FIELD_REPORT_URL",
      args.env.GHL_FIELD_SCORE?.trim() ? "" : "GHL_FIELD_SCORE",
      args.env.GHL_FIELD_VARIANT?.trim() ? "" : "GHL_FIELD_VARIANT"
    ].filter(Boolean);
    const detail = missing.length > 0 ? `Contact upserted. Custom field keys not set: ${missing.join(", ")}.` : null;
    return { status: "created", detail };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The request failed.";
    return { status: "error", detail: message.replaceAll(token, "[redacted]").slice(0, 180) };
  }
}
function contactNote(args) {
  return [
    "AI Visibility Check",
    `Variant: ${args.variant}`,
    `Business: ${args.lead.businessName}`,
    args.island ? `Area: ${args.island}` : "",
    `Score: ${args.score}`,
    `Report: ${args.reportUrl}`,
    `Texting consent: ${args.lead.smsConsent ? "YES, box checked by the person" : "NO, box not checked"}`,
    "This site did not send an email or a text."
  ].filter(Boolean).join("\n");
}
function contactIdFrom(data) {
  if (!data || typeof data !== "object") return "";
  const contact = data.contact;
  return typeof contact?.id === "string" ? contact.id : "";
}
async function ghlPost(fetchImpl, token, path3, body) {
  const response = await fetchImpl(GHL_BASE + path3, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Version: "2021-07-28",
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2e4)
  });
  const text2 = await response.text();
  if (!response.ok) {
    const cleaned = text2.replaceAll(token, "[redacted]").replace(/\s+/g, " ").slice(0, 180);
    return { ok: false, detail: `GoHighLevel returned ${response.status}. ${cleaned}` };
  }
  if (!text2) return { ok: true, data: {} };
  try {
    return { ok: true, data: JSON.parse(text2) };
  } catch {
    return { ok: true, data: {} };
  }
}

// server/ai-visibility/pool.ts
async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Math.max(1, Math.min(limit, items.length));
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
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
  const text2 = place.editorialSummary?.trim() ?? "";
  if (text2.length >= THRESHOLDS.editorialMinChars) {
    return check(
      "editorial",
      "Editorial summary",
      "pass",
      checked,
      `Google has published an editorial summary (${text2.length} characters).`,
      fix
    );
  }
  if (text2.length > 0) {
    return check(
      "editorial",
      "Editorial summary",
      "fail",
      checked,
      `Google's editorial summary is only ${text2.length} characters. The checklist looks for at least ${THRESHOLDS.editorialMinChars}.`,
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

// server/ai-visibility/validate.ts
function validateAuditInput(raw) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Send the business, keywords, and contact details." };
  const body = raw;
  const placeId = typeof body.placeId === "string" ? body.placeId.trim() : "";
  if (!/^sample:[a-z0-9-]{3,40}$/.test(placeId) && !/^[A-Za-z0-9_-]{8,256}$/.test(placeId)) {
    return { ok: false, error: "Choose a business from the suggestions." };
  }
  const sessionToken = typeof body.sessionToken === "string" ? body.sessionToken.trim().slice(0, 128) : "";
  const variant = body.variant === "B" ? "B" : "A";
  if (!Array.isArray(body.keywords)) return { ok: false, error: "Add at least one keyword." };
  const keywords = body.keywords.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean);
  if (keywords.length < 1 || keywords.length > 3) return { ok: false, error: "Add 1 to 3 keywords." };
  if (keywords.some((keyword) => keyword.length > 80)) return { ok: false, error: "Keep each keyword under 80 characters." };
  const lead = body.lead;
  if (!lead || typeof lead !== "object") return { ok: false, error: "Add your first name and email." };
  const leadBody = lead;
  const firstName = typeof leadBody.firstName === "string" ? leadBody.firstName.trim() : "";
  const email = typeof leadBody.email === "string" ? leadBody.email.trim() : "";
  const phone = typeof leadBody.phone === "string" ? leadBody.phone.trim() : "";
  const businessName = typeof leadBody.businessName === "string" ? leadBody.businessName.trim() : "";
  const listing = typeof leadBody.listing === "string" ? leadBody.listing.trim() : "";
  if (firstName.length < 2 || firstName.length > 80) return { ok: false, error: "Add a first name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { ok: false, error: "Add a valid email." };
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7 || phone.length > 40) return { ok: false, error: "That phone number is too short." };
  }
  if (businessName.length < 2 || businessName.length > 160) return { ok: false, error: "Add the business name." };
  if (listing.length < 2 || listing.length > 400) {
    return { ok: false, error: "Add the Google listing name and town, or a Maps link." };
  }
  if (typeof leadBody.smsConsent !== "boolean") {
    return { ok: false, error: "The text-message box has to be sent as checked or unchecked." };
  }
  return {
    ok: true,
    value: {
      placeId,
      sessionToken,
      keywords,
      variant,
      lead: { firstName, email, phone, businessName, listing, smsConsent: leadBody.smsConsent }
    }
  };
}

// server/ai-visibility/audit-service.ts
var hits = /* @__PURE__ */ new Map();
function allowRequest(key, limit, windowMs, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
async function handleAudit(raw, deps) {
  const parsed = validateAuditInput(raw);
  if (!parsed.ok) return { ok: false, status: 400, error: parsed.error };
  const limitKey = deps.rateLimitKey ?? "local";
  if (!deps.skipRateLimit && !allowRequest(`audit:${limitKey}`, 8, 60 * 60 * 1e3, (deps.now ?? (() => /* @__PURE__ */ new Date()))().getTime())) {
    return { ok: false, status: 429, error: "Too many audits from this network in the last hour. Try again later." };
  }
  const input = parsed.value;
  const demo = isDemoMode(deps.env);
  const sampleRequest = input.placeId.startsWith("sample:");
  if (sampleRequest && input.placeId !== SAMPLE_PLACE_ID) {
    return { ok: false, status: 400, error: "That sample listing is not available." };
  }
  if (!demo && sampleRequest) {
    return { ok: false, status: 400, error: "Sample listings are only available in demo mode." };
  }
  if (demo && !sampleRequest) {
    return { ok: false, status: 400, error: "Demo mode only audits the sample listing. Pick Hale Kai Plumbing, or turn demo mode off." };
  }
  if (!demo && !deps.places) {
    return { ok: false, status: 400, error: "Add GOOGLE_PLACES_API_KEY to run a live audit." };
  }
  const settings = auditSettings(deps.env);
  const brand = getBrand(deps.env);
  const now = deps.now ?? (() => /* @__PURE__ */ new Date());
  const id = deps.id ?? (() => crypto.randomUUID());
  const created = now();
  const leadId = id();
  const mode = demo ? "sample" : "live";
  if (mode === "live") {
    const plan = planUsage(input.keywords.length, settings.gridSize, settings.maxCalls);
    if (!plan.ok) return { ok: false, status: 400, error: plan.reason ?? "This audit is over the call cap." };
  }
  const lead = {
    id: leadId,
    createdAt: created.toISOString(),
    name: input.lead.firstName,
    email: input.lead.email,
    phone: input.lead.phone,
    smsConsent: input.lead.smsConsent,
    placeId: input.placeId,
    businessName: input.lead.businessName,
    listing: input.lead.listing,
    keywords: input.keywords,
    reportId: null,
    mode,
    ghlStatus: "pending",
    ghlDetail: null
  };
  await deps.store.saveLead(lead);
  try {
    const report = mode === "sample" ? await sampleAuditReport({
      id: leadId,
      created,
      keywords: input.keywords,
      agencyName: brand.name,
      bookingUrl: brand.bookingUrl,
      settings,
      env: deps.env,
      fetchImpl: deps.fetchImpl
    }) : await liveAuditReport({
      id: leadId,
      created,
      placeId: input.placeId,
      sessionToken: input.sessionToken,
      keywords: input.keywords,
      agencyName: brand.name,
      bookingUrl: brand.bookingUrl,
      settings,
      places: deps.places,
      env: deps.env,
      fetchImpl: deps.fetchImpl
    });
    report.variant = input.variant;
    if (input.variant === "B") {
      report.assistantBrief = await runAssistantBrief({
        place: report.business,
        service: servicePhrase(
          input.keywords[0] || report.business.primaryTypeDisplayName || "local business",
          report.business.town || ""
        ),
        askedOn: report.createdAt,
        sample: report.mode === "sample",
        env: deps.env,
        fetchImpl: deps.fetchImpl
      });
    }
    await deps.store.saveReport(report);
    if (!deps.skipPlacesLog) logReportPlacesCalls(report, 0);
    const reportUrl = reportPublicUrl(deps.env, deps.reportOrigin ?? "", report.id);
    const ghl = await pushAiVisibilityContact({
      lead: {
        firstName: input.lead.firstName,
        email: input.lead.email,
        phone: input.lead.phone,
        businessName: input.lead.businessName,
        smsConsent: input.lead.smsConsent
      },
      reportUrl,
      score: report.score.percent,
      variant: input.variant,
      env: deps.env,
      fetchImpl: deps.fetchImpl
    });
    await deps.store.updateLead(leadId, {
      reportId: report.id,
      mode: report.mode,
      ghlStatus: ghl.status,
      ghlDetail: ghl.detail
    });
    return { ok: true, reportId: report.id, mode: report.mode };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The audit could not be finished.";
    await deps.store.updateLead(leadId, { ghlStatus: "skipped", ghlDetail: "The report was not created, so the contact was not sent." });
    return { ok: false, status: 502, error: message, leadSaved: true };
  }
}
async function sampleAuditReport(args) {
  const report = buildSampleReport({
    id: args.id,
    createdAt: args.created.toISOString(),
    keywords: args.keywords,
    agencyName: args.agencyName,
    bookingUrl: args.bookingUrl || null,
    gridSize: args.settings.gridSize,
    radiusMiles: args.settings.radiusMiles,
    searchRadiusMeters: args.settings.searchRadiusMeters
  });
  const business = samplePlace(args.created);
  const ai = await runAiChecks({
    businessName: business.name,
    category: business.primaryTypeDisplayName || "plumber",
    town: business.town,
    env: args.env,
    fetchImpl: args.fetchImpl,
    sample: true
  });
  report.aiPrompt = ai.prompt;
  report.ai = ai.checks;
  return report;
}
async function liveAuditReport(args) {
  const business = await args.places.getDetails(args.placeId, args.sessionToken || void 0);
  const score = scorePlace(business, args.created, args.agencyName);
  const category = categoryFor(business);
  let keywordReports = [];
  let locationNote = null;
  let enterpriseCalls = 0;
  let idCalls = 0;
  if (business.latitude == null || business.longitude == null) {
    locationNote = "Google did not return a map point for this listing, so the nearby search and the rank grid were not run.";
  } else {
    const latitude = business.latitude;
    const longitude = business.longitude;
    const template = buildGrid(latitude, longitude, args.settings.gridSize, args.settings.radiusMiles);
    keywordReports = [];
    for (const keyword of args.keywords) {
      const found = await args.places.searchCompetitors(keyword, latitude, longitude, args.settings.competitorRadiusMeters);
      enterpriseCalls += 1;
      const competitors = found.filter((item) => item.id !== business.id).slice(0, 3);
      const grid = await mapPool(template, args.settings.concurrency, async (point) => {
        try {
          const ids = await args.places.searchIds(keyword, point.latitude, point.longitude, args.settings.searchRadiusMeters);
          idCalls += 1;
          const position = positionOf(business.id, ids);
          return { ...point, rank: position.rank, displayRank: position.display };
        } catch {
          idCalls += 1;
          return { ...point, rank: null, displayRank: "\u2014", error: "Search failed" };
        }
      });
      const summary = summarizeRanks(grid);
      keywordReports.push({
        keyword,
        competitors,
        grid,
        averageRank: summary.averageRank,
        averageRankLabel: summary.averageRankLabel,
        pointsChecked: grid.length,
        pointsFailed: summary.pointsFailed
      });
    }
  }
  const ai = await runAiChecks({
    businessName: business.name,
    category,
    town: business.town,
    env: args.env,
    fetchImpl: args.fetchImpl,
    sample: false
  });
  return {
    id: args.id,
    createdAt: args.created.toISOString(),
    mode: "live",
    variant: "A",
    assistantBrief: null,
    business,
    keywords: args.keywords,
    score,
    keywordReports,
    locationNote,
    aiPrompt: ai.prompt,
    ai: ai.checks,
    bookingUrl: args.bookingUrl || null,
    agencyName: args.agencyName,
    usage: {
      placeDetailsEnterpriseAtmosphere: 1,
      textSearchEnterprise: enterpriseCalls,
      textSearchIdsOnly: idCalls,
      estimatedUsdAtListPrice: roundUsd(
        1 * LIST_PRICES_USD.placeDetailsEnterpriseAtmosphere + enterpriseCalls * LIST_PRICES_USD.textSearchEnterprise + idCalls * LIST_PRICES_USD.textSearchIdsOnly
      ),
      note: COST_NOTE
    },
    grid: {
      size: args.settings.gridSize,
      radiusMiles: args.settings.radiusMiles,
      searchRadiusMeters: args.settings.searchRadiusMeters
    }
  };
}
function categoryFor(place) {
  return place.primaryTypeDisplayName || (place.primaryType ? humanizeType(place.primaryType) : "local business");
}
function placesCallCount(report) {
  return report.usage.placeDetailsEnterpriseAtmosphere + report.usage.textSearchEnterprise + report.usage.textSearchIdsOnly;
}
function logReportPlacesCalls(report, lookupCalls = 0) {
  const calls = placesCallCount(report) + lookupCalls;
  console.info(
    `[places] report ${report.id} calls=${calls} grid=${report.grid.size} keywords=${report.keywords.length} lookup=${lookupCalls} estimatedUsd=${report.usage.estimatedUsdAtListPrice}`
  );
}

// server/ai-visibility/visibility-check.ts
function validateVisibilityForm(raw, env = process.env) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Add your name, email, phone, business, and area." };
  const body = raw;
  const variant = body.variant === "B" ? "B" : body.variant === "A" ? "A" : null;
  if (!variant) return { ok: false, error: "Choose Google or ChatGPT first." };
  const firstName = text(body.firstName, 80);
  const email = text(body.email, 200).toLowerCase();
  const phone = text(body.phone, 40);
  const businessName = text(body.businessName, 160);
  const island = text(body.island, 80);
  const honeypot = text(body.companyWebsite ?? body.company_website, 200);
  if (firstName.length < 2) return { ok: false, error: "Add your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Add a valid email." };
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return { ok: false, error: "Add a phone number with at least 10 digits." };
  if (businessName.length < 2) return { ok: false, error: "Add the business name." };
  const areas = serviceAreas(env);
  if (!areas.some((area) => area.toLowerCase() === island.toLowerCase())) {
    return { ok: false, error: "Choose an area from the list." };
  }
  const canonicalIsland = areas.find((area) => area.toLowerCase() === island.toLowerCase()) || island;
  if (typeof body.smsConsent !== "boolean") return { ok: false, error: "The text-message box has to be sent as checked or unchecked." };
  return {
    ok: true,
    value: {
      variant,
      firstName,
      email,
      phone,
      businessName,
      island: canonicalIsland,
      smsConsent: body.smsConsent,
      honeypot
    }
  };
}
function text(value, max) {
  return typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : "";
}
async function handleVisibilityCheck(raw, deps) {
  const parsed = validateVisibilityForm(raw, deps.env);
  if (!parsed.ok) return { ok: false, status: 400, error: parsed.error };
  const input = parsed.value;
  if (input.honeypot) return { ok: true, reportId: "", mode: "sample" };
  const limitKey = deps.rateLimitKey ?? "local";
  if (!allowRequest(`audit:${limitKey}`, 8, 60 * 60 * 1e3, (deps.now ?? (() => /* @__PURE__ */ new Date()))().getTime())) {
    return { ok: false, status: 429, error: "Too many checks from this network in the last hour. Try again later." };
  }
  const demoPlaces = isDemoMode(deps.env);
  const settings = auditSettings(deps.env);
  const brand = getBrand(deps.env);
  const agencyName = brand.name;
  const now = deps.now ?? (() => /* @__PURE__ */ new Date());
  const id = deps.id ?? (() => crypto.randomUUID().replace(/-/g, "").slice(0, 16));
  const created = now();
  const reportId = id();
  if (input.variant === "B") {
    return finishChatGptReport({ input, deps, agencyName, brandUrl: brand.bookingUrl, reportId, created, demoPlaces, settings });
  }
  if (demoPlaces || !deps.places) {
    const report = await sampleGoogleReport({
      id: reportId,
      created,
      businessName: input.businessName,
      island: input.island,
      agencyName,
      bookingUrl: brand.bookingUrl,
      settings,
      env: deps.env,
      fetchImpl: deps.fetchImpl
    });
    return persistAndPush({ report, input, deps, lookupCalls: 0 });
  }
  const places = deps.places;
  if (!places.findPlaces) return { ok: false, status: 400, error: "Google lookup is not available." };
  const keywordPlan = planUsage(1, settings.gridSize, settings.maxCalls);
  if (!keywordPlan.ok || keywordPlan.totalCalls + 1 > settings.maxCalls) {
    return {
      ok: false,
      status: 400,
      error: keywordPlan.reason || `This report would make more than ${settings.maxCalls} Places calls. Lower AUDIT_GRID_SIZE or raise AUDIT_MAX_PLACES_CALLS.`
    };
  }
  let found;
  try {
    found = await places.findPlaces(`${input.businessName} ${input.island}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Google lookup failed.";
    return { ok: false, status: 502, error: message };
  }
  const match = found[0];
  if (!match) {
    return { ok: false, status: 404, error: "Google did not return a listing for that business and area. Check the name and try again." };
  }
  let cached = null;
  const wrapped = {
    ...places,
    async getDetails(placeId, sessionToken) {
      if (cached && cached.id === placeId) return cached;
      cached = await places.getDetails(placeId, sessionToken);
      return cached;
    }
  };
  try {
    cached = await places.getDetails(match.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Google lookup failed.";
    return { ok: false, status: 502, error: message };
  }
  const keyword = `${categoryFor(cached)} ${input.island}`.replace(/\s+/g, " ").trim();
  return handleAudit(
    {
      placeId: match.id,
      sessionToken: "",
      keywords: [keyword],
      variant: "A",
      lead: leadFrom(input)
    },
    { ...deps, places: wrapped, id: () => reportId, skipPlacesLog: true, skipRateLimit: true, now: () => created }
  ).then(async (result) => {
    if (!result.ok) return result;
    const saved = await deps.store.getReport(result.reportId);
    if (saved) {
      saved.business = { ...saved.business };
      logReportPlacesCalls(saved, 1);
    }
    return result;
  });
}
async function finishChatGptReport(args) {
  const { input, deps } = args;
  let place = namedPlace(input.businessName, input.island, args.created);
  let lookupCalls = 0;
  let mode = "sample";
  if (!args.demoPlaces && deps.places?.findPlaces) {
    try {
      const found = await deps.places.findPlaces(`${input.businessName} ${input.island}`);
      lookupCalls += 1;
      if (found[0]) {
        place = await deps.places.getDetails(found[0].id);
        lookupCalls += 1;
        mode = "live";
      }
    } catch (error) {
      console.info("[places] chatgpt lookup failed", error instanceof Error ? error.message.slice(0, 160) : "error");
      place = namedPlace(input.businessName, input.island, args.created);
      mode = "sample";
    }
  }
  const openaiReady = Boolean(deps.env.OPENAI_API_KEY?.trim());
  const service = servicePhrase(place.primaryTypeDisplayName || "local business", place.town || input.island);
  const brief = await runAssistantBrief({
    place,
    service,
    askedOn: args.created.toISOString(),
    sample: !openaiReady,
    openaiOnly: true,
    env: deps.env,
    fetchImpl: deps.fetchImpl
  });
  const score = scorePlace(place, args.created, args.agencyName);
  const report = {
    id: args.reportId,
    createdAt: args.created.toISOString(),
    mode: brief.sample ? "sample" : "live",
    variant: "B",
    assistantBrief: brief,
    business: place,
    keywords: [service],
    score,
    keywordReports: [],
    locationNote: mode === "sample" ? "Google was not called for this ChatGPT report." : null,
    aiPrompt: `What do you know about ${place.name} in ${place.town || input.island}?`,
    ai: [],
    bookingUrl: args.brandUrl || null,
    agencyName: args.agencyName,
    usage: {
      placeDetailsEnterpriseAtmosphere: lookupCalls > 1 ? 1 : 0,
      textSearchEnterprise: lookupCalls > 0 ? 1 : 0,
      textSearchIdsOnly: 0,
      estimatedUsdAtListPrice: 0,
      note: "Version B asks ChatGPT. Places calls are only a name lookup when a key is set."
    },
    grid: { size: args.settings.gridSize, radiusMiles: args.settings.radiusMiles, searchRadiusMeters: args.settings.searchRadiusMeters }
  };
  return persistAndPush({ report, input, deps, lookupCalls: 0 });
}
async function sampleGoogleReport(args) {
  const keyword = `plumber ${args.island}`;
  const report = buildSampleReport({
    id: args.id,
    createdAt: args.created.toISOString(),
    keywords: [keyword],
    agencyName: args.agencyName,
    bookingUrl: args.bookingUrl || null,
    gridSize: args.settings.gridSize,
    radiusMiles: args.settings.radiusMiles,
    searchRadiusMeters: args.settings.searchRadiusMeters
  });
  report.variant = "A";
  report.business = {
    ...report.business,
    name: args.businessName,
    town: args.island,
    formattedAddress: `${args.island} \xB7 Sample listing. Google was not called.`
  };
  report.score = scorePlace(report.business, args.created, args.agencyName);
  const ai = await runAiChecks({
    businessName: args.businessName,
    category: "plumber",
    town: args.island,
    env: args.env,
    fetchImpl: args.fetchImpl,
    sample: true
  });
  report.aiPrompt = ai.prompt;
  report.ai = ai.checks;
  report.locationNote = "Sample mode. These figures illustrate the layout. They are not a live Google lookup.";
  return report;
}
async function persistAndPush(args) {
  const { report, input, deps } = args;
  const created = report.createdAt;
  const lead = {
    id: report.id,
    createdAt: created,
    name: input.firstName,
    email: input.email,
    phone: input.phone,
    smsConsent: input.smsConsent,
    placeId: report.business.id,
    businessName: input.businessName,
    listing: `${input.businessName}, ${input.island}`,
    island: input.island,
    variant: input.variant,
    keywords: report.keywords,
    reportId: null,
    mode: report.mode,
    ghlStatus: "pending",
    ghlDetail: null
  };
  await deps.store.saveLead(lead);
  await deps.store.saveReport(report);
  logReportPlacesCalls(report, args.lookupCalls);
  const reportUrl = reportPublicUrl(deps.env, deps.reportOrigin ?? "", report.id);
  const ghl = await pushAiVisibilityContact({
    lead: {
      firstName: input.firstName,
      email: input.email,
      phone: input.phone,
      businessName: input.businessName,
      smsConsent: input.smsConsent
    },
    reportUrl,
    score: report.score.percent,
    variant: input.variant,
    island: input.island,
    env: deps.env,
    fetchImpl: deps.fetchImpl
  });
  await deps.store.updateLead(report.id, { reportId: report.id, mode: report.mode, ghlStatus: ghl.status, ghlDetail: ghl.detail });
  return { ok: true, reportId: report.id, mode: report.mode };
}
function leadFrom(input) {
  return {
    firstName: input.firstName,
    email: input.email,
    phone: input.phone,
    businessName: input.businessName,
    listing: `${input.businessName}, ${input.island}`,
    smsConsent: input.smsConsent
  };
}
function namedPlace(name, island, now) {
  const base = samplePlace(now);
  return {
    ...base,
    id: "sample:submitted",
    name,
    town: island,
    formattedAddress: `${island} \xB7 Not a live Google lookup`,
    nationalPhoneNumber: null,
    internationalPhoneNumber: null,
    websiteUri: null,
    googleMapsUri: null,
    rating: null,
    userRatingCount: null,
    photoCount: 0,
    weekdayDescriptions: [],
    hasHours: false,
    editorialSummary: null,
    reviewPublishTimes: [],
    businessStatus: null,
    primaryTypeDisplayName: "Local business",
    primaryType: "local_business"
  };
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
async function postVisibility(body, options = {}) {
  const env = options.env ?? process.env;
  const apiKey = env.GOOGLE_PLACES_API_KEY?.trim();
  const result = await handleVisibilityCheck(body, {
    env,
    store: getStore(),
    places: apiKey ? createPlacesClient(apiKey) : null,
    reportOrigin: options.origin || env.APP_BASE_URL || "",
    rateLimitKey: options.rateLimitKey || "local"
  });
  if (!result.ok) return { status: result.status, json: { ok: false, error: result.error } };
  if (!result.reportId) return { status: 200, json: { ok: true } };
  const origin = (options.origin || env.APP_BASE_URL || "").replace(/\/$/, "");
  const reportUrl = origin ? `${origin}/report/${result.reportId}` : `/report/${result.reportId}`;
  return { status: 200, json: { ok: true, reportId: result.reportId, mode: result.mode, reportUrl } };
}

// api/handlers/visibility.ts
async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  if (!sameOrigin(req)) return res.status(403).json({ ok: false, error: "forbidden" });
  const body = typeof req.body === "string" ? safeParse(req.body) : req.body || {};
  const result = await postVisibility(body, {
    origin: requestOrigin(req),
    rateLimitKey: clientKey(req)
  });
  return res.status(result.status).json(result.json);
}
function sameOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}
function requestOrigin(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return "";
  const proto = req.headers["x-forwarded-proto"] || "https";
  return `${proto}://${host}`;
}
function clientKey(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || "local";
}
function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}
export {
  handler as default
};
