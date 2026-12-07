import { runAiChecks } from "./ai";
import { planUsage } from "./budget";
import { runAssistantBrief, servicePhrase } from "./assistant-brief";
import { allowRequest, handleAudit, categoryFor, logReportPlacesCalls, type HandleDeps, type HandleResult } from "./audit-service";
import { auditSettings, getBrand, isDemoMode, serviceAreas } from "./config";
import { pushAiVisibilityContact, reportPublicUrl } from "./integrations";
import type { PlacesClient } from "./places";
import { buildSampleReport, samplePlace } from "./sample";
import { scorePlace } from "./scoring";
import type { AuditReport, Lead, PublicPlace } from "./types";

export type VisibilityInput = {
  variant: "A" | "B";
  firstName: string;
  email: string;
  phone: string;
  businessName: string;
  island: string;
  smsConsent: boolean;
  honeypot: string;
};

export function validateVisibilityForm(raw: unknown, env: NodeJS.ProcessEnv = process.env): { ok: true; value: VisibilityInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Add your name, email, phone, business, and area." };
  const body = raw as Record<string, unknown>;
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
      honeypot,
    },
  };
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : "";
}

export async function handleVisibilityCheck(raw: unknown, deps: HandleDeps): Promise<HandleResult> {
  const parsed = validateVisibilityForm(raw, deps.env);
  if (!parsed.ok) return { ok: false, status: 400, error: parsed.error };
  const input = parsed.value;
  if (input.honeypot) return { ok: true, reportId: "", mode: "sample" };

  const limitKey = deps.rateLimitKey ?? "local";
  if (!allowRequest(`audit:${limitKey}`, 8, 60 * 60 * 1000, (deps.now ?? (() => new Date()))().getTime())) {
    return { ok: false, status: 429, error: "Too many checks from this network in the last hour. Try again later." };
  }

  const demoPlaces = isDemoMode(deps.env);
  const settings = auditSettings(deps.env);
  const brand = getBrand(deps.env);
  const agencyName = brand.name;
  const now = deps.now ?? (() => new Date());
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
      fetchImpl: deps.fetchImpl,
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
      error: keywordPlan.reason || `This report would make more than ${settings.maxCalls} Places calls. Lower AUDIT_GRID_SIZE or raise AUDIT_MAX_PLACES_CALLS.`,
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

  let cached: PublicPlace | null = null;
  const wrapped: PlacesClient = {
    ...places,
    async getDetails(placeId, sessionToken) {
      if (cached && cached.id === placeId) return cached;
      cached = await places.getDetails(placeId, sessionToken);
      return cached;
    },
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
      lead: leadFrom(input),
    },
    { ...deps, places: wrapped, id: () => reportId, skipPlacesLog: true, skipRateLimit: true, now: () => created },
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

async function finishChatGptReport(args: {
  input: VisibilityInput;
  deps: HandleDeps;
  agencyName: string;
  brandUrl: string;
  reportId: string;
  created: Date;
  demoPlaces: boolean;
  settings: ReturnType<typeof auditSettings>;
}): Promise<HandleResult> {
  const { input, deps } = args;
  let place = namedPlace(input.businessName, input.island, args.created);
  let lookupCalls = 0;
  let mode: "live" | "sample" = "sample";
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
    fetchImpl: deps.fetchImpl,
  });
  const score = scorePlace(place, args.created, args.agencyName);
  const report: AuditReport = {
    id: args.reportId,
    createdAt: args.created.toISOString(),
    mode: brief.sample ? "sample" : "live",
    variant: "B",
    assistantBrief: brief,
    business: place,
    keywords: [service],
    score,
    keywordReports: [],
    locationNote: mode === "sample" ? "This example does not include a live Google lookup." : null,
    aiPrompt: `What do you know about ${place.name} in ${place.town || input.island}?`,
    ai: [],
    bookingUrl: args.brandUrl || null,
    agencyName: args.agencyName,
    usage: {
      placeDetailsEnterpriseAtmosphere: lookupCalls > 1 ? 1 : 0,
      textSearchEnterprise: lookupCalls > 0 ? 1 : 0,
      textSearchIdsOnly: 0,
      estimatedUsdAtListPrice: 0,
      note: "Version B asks ChatGPT. Places calls are only a name lookup when a key is set.",
    },
    grid: { size: args.settings.gridSize, radiusMiles: args.settings.radiusMiles, searchRadiusMeters: args.settings.searchRadiusMeters },
  };
  return persistAndPush({ report, input, deps, lookupCalls: 0 });
}

async function sampleGoogleReport(args: {
  id: string;
  created: Date;
  businessName: string;
  island: string;
  agencyName: string;
  bookingUrl: string;
  settings: ReturnType<typeof auditSettings>;
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}): Promise<AuditReport> {
  const keyword = `plumber ${args.island}`;
  const report = buildSampleReport({
    id: args.id,
    createdAt: args.created.toISOString(),
    keywords: [keyword],
    agencyName: args.agencyName,
    bookingUrl: args.bookingUrl || null,
    gridSize: args.settings.gridSize,
    radiusMiles: args.settings.radiusMiles,
    searchRadiusMeters: args.settings.searchRadiusMeters,
  });
  report.variant = "A";
  report.business = {
    ...report.business,
    name: args.businessName,
    town: args.island,
    formattedAddress: `${args.island} · Example listing`,
  };
  report.score = scorePlace(report.business, args.created, args.agencyName);
  const ai = await runAiChecks({
    businessName: args.businessName,
    category: "plumber",
    town: args.island,
    env: args.env,
    fetchImpl: args.fetchImpl,
    sample: true,
  });
  report.aiPrompt = ai.prompt;
  report.ai = ai.checks;
  report.locationNote = "This is an example report. The figures show the layout, not a live Google lookup, and they do not promise a ranking.";
  return report;
}

async function persistAndPush(args: {
  report: AuditReport;
  input: VisibilityInput;
  deps: HandleDeps;
  lookupCalls: number;
}): Promise<HandleResult> {
  const { report, input, deps } = args;
  const created = report.createdAt;
  const lead: Lead = {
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
    ghlDetail: null,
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
      smsConsent: input.smsConsent,
    },
    reportUrl,
    score: report.score.percent,
    variant: input.variant,
    island: input.island,
    env: deps.env,
    fetchImpl: deps.fetchImpl,
  });
  await deps.store.updateLead(report.id, { reportId: report.id, mode: report.mode, ghlStatus: ghl.status, ghlDetail: ghl.detail });
  return { ok: true, reportId: report.id, mode: report.mode };
}

function leadFrom(input: VisibilityInput) {
  return {
    firstName: input.firstName,
    email: input.email,
    phone: input.phone,
    businessName: input.businessName,
    listing: `${input.businessName}, ${input.island}`,
    smsConsent: input.smsConsent,
  };
}

function namedPlace(name: string, island: string, now: Date): PublicPlace {
  const base = samplePlace(now);
  return {
    ...base,
    id: "sample:submitted",
    name,
    town: island,
    formattedAddress: `${island} · Example listing`,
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
    primaryType: "local_business",
  };
}
