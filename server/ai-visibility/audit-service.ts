import { runAiChecks } from "./ai";
import { COST_NOTE, LIST_PRICES_USD, planUsage, roundUsd } from "./budget";
import { auditSettings, getBrand, isDemoMode } from "./config";
import { buildGrid, positionOf, summarizeRanks } from "./grid";
import { runAssistantBrief, servicePhrase } from "./assistant-brief";
import { pushAiVisibilityContact, reportPublicUrl } from "./integrations";
import { mapPool } from "./pool";
import type { PlacesClient } from "./places";
import { buildSampleReport, SAMPLE_PLACE_ID, samplePlace } from "./sample";
import { humanizeType, scorePlace } from "./scoring";
import type { LeadStore } from "./store";
import type { AuditReport, GridPoint, KeywordReport, Lead, PublicPlace } from "./types";
import { validateAuditInput } from "./validate";

const hits = new Map<string, number[]>();

export function allowRequest(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export type HandleDeps = {
  env: NodeJS.ProcessEnv;
  store: LeadStore;
  places: PlacesClient | null;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  id?: () => string;
  rateLimitKey?: string;
  reportOrigin?: string;
  /** Set when the caller logs a total that includes a name lookup. */
  skipPlacesLog?: boolean;
  /** Set when the caller already applied the rate limit. */
  skipRateLimit?: boolean;
};

export type HandleResult =
  | { ok: true; reportId: string; mode: "live" | "sample" }
  | { ok: false; status: number; error: string; leadSaved?: boolean };

export async function handleAudit(raw: unknown, deps: HandleDeps): Promise<HandleResult> {
  const parsed = validateAuditInput(raw);
  if (!parsed.ok) return { ok: false, status: 400, error: parsed.error };

  const limitKey = deps.rateLimitKey ?? "local";
  if (!deps.skipRateLimit && !allowRequest(`audit:${limitKey}`, 8, 60 * 60 * 1000, (deps.now ?? (() => new Date()))().getTime())) {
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
  const now = deps.now ?? (() => new Date());
  const id = deps.id ?? (() => crypto.randomUUID());
  const created = now();
  const leadId = id();
  const mode = demo ? "sample" : "live";

  if (mode === "live") {
    const plan = planUsage(input.keywords.length, settings.gridSize, settings.maxCalls);
    if (!plan.ok) return { ok: false, status: 400, error: plan.reason ?? "This audit is over the call cap." };
  }

  const lead: Lead = {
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
    ghlDetail: null,
  };
  await deps.store.saveLead(lead);

  try {
    const report =
      mode === "sample"
        ? await sampleAuditReport({
            id: leadId,
            created,
            keywords: input.keywords,
            agencyName: brand.name,
            bookingUrl: brand.bookingUrl,
            settings,
            env: deps.env,
            fetchImpl: deps.fetchImpl,
          })
        : await liveAuditReport({
            id: leadId,
            created,
            placeId: input.placeId,
            sessionToken: input.sessionToken,
            keywords: input.keywords,
            agencyName: brand.name,
            bookingUrl: brand.bookingUrl,
            settings,
            places: deps.places as PlacesClient,
            env: deps.env,
            fetchImpl: deps.fetchImpl,
          });
    report.variant = input.variant;
    if (input.variant === "B") {
      report.assistantBrief = await runAssistantBrief({
        place: report.business,
        service: servicePhrase(
          input.keywords[0] || report.business.primaryTypeDisplayName || "local business",
          report.business.town || "",
        ),
        askedOn: report.createdAt,
        sample: report.mode === "sample",
        env: deps.env,
        fetchImpl: deps.fetchImpl,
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
        smsConsent: input.lead.smsConsent,
      },
      reportUrl,
      score: report.score.percent,
      variant: input.variant,
      env: deps.env,
      fetchImpl: deps.fetchImpl,
    });
    await deps.store.updateLead(leadId, {
      reportId: report.id,
      mode: report.mode,
      ghlStatus: ghl.status,
      ghlDetail: ghl.detail,
    });
    return { ok: true, reportId: report.id, mode: report.mode };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The audit could not be finished.";
    await deps.store.updateLead(leadId, { ghlStatus: "skipped", ghlDetail: "The report was not created, so the contact was not sent." });
    return { ok: false, status: 502, error: message, leadSaved: true };
  }
}

async function sampleAuditReport(args: {
  id: string;
  created: Date;
  keywords: string[];
  agencyName: string;
  bookingUrl: string;
  settings: ReturnType<typeof auditSettings>;
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}): Promise<AuditReport> {
  const report = buildSampleReport({
    id: args.id,
    createdAt: args.created.toISOString(),
    keywords: args.keywords,
    agencyName: args.agencyName,
    bookingUrl: args.bookingUrl || null,
    gridSize: args.settings.gridSize,
    radiusMiles: args.settings.radiusMiles,
    searchRadiusMeters: args.settings.searchRadiusMeters,
  });
  const business = samplePlace(args.created);
  const ai = await runAiChecks({
    businessName: business.name,
    category: business.primaryTypeDisplayName || "plumber",
    town: business.town,
    env: args.env,
    fetchImpl: args.fetchImpl,
    sample: true,
  });
  report.aiPrompt = ai.prompt;
  report.ai = ai.checks;
  return report;
}

async function liveAuditReport(args: {
  id: string;
  created: Date;
  placeId: string;
  sessionToken: string;
  keywords: string[];
  agencyName: string;
  bookingUrl: string;
  settings: ReturnType<typeof auditSettings>;
  places: PlacesClient;
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}): Promise<AuditReport> {
  const business = await args.places.getDetails(args.placeId, args.sessionToken || undefined);
  const score = scorePlace(business, args.created, args.agencyName);
  const category = categoryFor(business);
  let keywordReports: KeywordReport[] = [];
  let locationNote: string | null = null;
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
          return { ...point, rank: position.rank, displayRank: position.display } satisfies GridPoint;
        } catch {
          idCalls += 1;
          return { ...point, rank: null, displayRank: "—", error: "Search failed" } satisfies GridPoint;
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
        pointsFailed: summary.pointsFailed,
      });
    }
  }

  const ai = await runAiChecks({
    businessName: business.name,
    category,
    town: business.town,
    env: args.env,
    fetchImpl: args.fetchImpl,
    sample: false,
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
        1 * LIST_PRICES_USD.placeDetailsEnterpriseAtmosphere +
          enterpriseCalls * LIST_PRICES_USD.textSearchEnterprise +
          idCalls * LIST_PRICES_USD.textSearchIdsOnly,
      ),
      note: COST_NOTE,
    },
    grid: {
      size: args.settings.gridSize,
      radiusMiles: args.settings.radiusMiles,
      searchRadiusMeters: args.settings.searchRadiusMeters,
    },
  };
}

export function categoryFor(place: PublicPlace): string {
  return place.primaryTypeDisplayName || (place.primaryType ? humanizeType(place.primaryType) : "local business");
}

export function placesCallCount(report: { usage: { placeDetailsEnterpriseAtmosphere: number; textSearchEnterprise: number; textSearchIdsOnly: number } }): number {
  return report.usage.placeDetailsEnterpriseAtmosphere + report.usage.textSearchEnterprise + report.usage.textSearchIdsOnly;
}

/** One line per report. `lookupCalls` is the name search that happens before the grid. */
export function logReportPlacesCalls(
  report: {
    id: string;
    usage: { placeDetailsEnterpriseAtmosphere: number; textSearchEnterprise: number; textSearchIdsOnly: number; estimatedUsdAtListPrice: number };
    grid: { size: number };
    keywords: string[];
  },
  lookupCalls = 0,
): void {
  const calls = placesCallCount(report) + lookupCalls;
  console.info(
    `[places] report ${report.id} calls=${calls} grid=${report.grid.size} keywords=${report.keywords.length} lookup=${lookupCalls} estimatedUsd=${report.usage.estimatedUsdAtListPrice}`,
  );
}
