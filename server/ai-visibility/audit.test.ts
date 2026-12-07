import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { handleAudit } from "./audit-service";
import { businessNamedIn, buildAiPrompt } from "./ai";
import { planUsage } from "./budget";
import { buildGrid, positionOf, summarizeRanks } from "./grid";
import { compareAnswerToListing, estimateGpt4oMiniUsd, sampleAssistantBrief, servicePhrase } from "./assistant-brief";
import { buildAiVisibilityPayload, ghlTags, pushAiVisibilityContact, toE164 } from "./integrations";
import { samplePlace } from "./sample";
import { COMPETITOR_FIELD_MASK, createPlacesClient, DETAILS_FIELD_MASK, parsePlace, RANK_FIELD_MASK } from "./places";
import { scorePlace } from "./scoring";
import { createFileStore, leadsToCsv, type LeadStore } from "./store";
import type { AuditReport, Lead, PublicPlace } from "./types";

function env(values: Record<string, string | undefined>): NodeJS.ProcessEnv {
  return values as NodeJS.ProcessEnv;
}

function memoryStore(): LeadStore & { leads: Lead[]; reports: Map<string, AuditReport> } {
  const leads: Lead[] = [];
  const reports = new Map<string, AuditReport>();
  return {
    leads,
    reports,
    async saveLead(lead) {
      leads.push(lead);
    },
    async updateLead(id, patch) {
      const index = leads.findIndex((lead) => lead.id === id);
      if (index >= 0) leads[index] = { ...leads[index], ...patch };
    },
    async listLeads() {
      return leads;
    },
    async saveReport(report) {
      reports.set(report.id, report);
    },
    async getReport(id) {
      return reports.get(id) ?? null;
    },
  };
}

function keysDeep(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) keysDeep(item, found);
    return found;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      found.push(key);
      keysDeep(child, found);
    }
  }
  return found;
}

const livePlace: PublicPlace = {
  id: "ChIJtestplace",
  name: "Hale Kai Plumbing",
  formattedAddress: "Kihei, HI",
  town: "Kihei",
  latitude: 20.76,
  longitude: -156.45,
  googleMapsUri: "https://maps.google.com/?cid=1",
  businessStatus: "OPERATIONAL",
  primaryType: "plumber",
  primaryTypeDisplayName: "Plumber",
  types: ["plumber", "establishment"],
  photoCount: 3,
  photoCountCapped: false,
  nationalPhoneNumber: "(808) 555-0148",
  internationalPhoneNumber: null,
  websiteUri: "https://halekai-plumbing.example",
  weekdayDescriptions: ["Monday: 8 AM – 5 PM"],
  hasHours: true,
  rating: 4.6,
  userRatingCount: 47,
  editorialSummary: null,
  reviewPublishTimes: ["2026-11-24T00:00:00.000Z"],
  attributesPresent: false,
  attributeLabels: [],
  pureServiceAreaBusiness: true,
};

describe("grid and rank", () => {
  it("builds a 5 by 5 grid centered on the business, a few miles across", () => {
    const points = buildGrid(20.76, -156.45, 5, 2);
    expect(points).toHaveLength(25);
    const center = points.find((point) => point.row === 2 && point.col === 2);
    expect(center?.latitude).toBeCloseTo(20.76, 4);
    expect(center?.longitude).toBeCloseTo(-156.45, 4);
    const north = points.find((point) => point.row === 4 && point.col === 2);
    const south = points.find((point) => point.row === 0 && point.col === 2);
    expect(north && south && north.latitude - south.latitude).toBeCloseTo((2 * 2) / 69, 3);
    expect(() => buildGrid(20, -156, 4, 2)).toThrow(/3, 5, or 7/);
  });

  it("marks a miss as 20+ and averages those points as 21", () => {
    expect(positionOf("abc", ["zzz", "abc", "qqq"])).toEqual({ rank: 2, display: "2" });
    expect(positionOf("abc", ["zzz"])).toEqual({ rank: null, display: "20+" });
    expect(positionOf("abc", Array.from({ length: 25 }, (_, index) => (index === 22 ? "abc" : `x${index}`)))).toEqual({
      rank: null,
      display: "20+",
    });
    const summary = summarizeRanks([
      { row: 0, col: 0, latitude: 0, longitude: 0, rank: 1, displayRank: "1" },
      { row: 0, col: 1, latitude: 0, longitude: 0, rank: null, displayRank: "20+" },
      { row: 0, col: 2, latitude: 0, longitude: 0, rank: null, displayRank: "—" },
    ]);
    expect(summary.averageRank).toBe(11);
    expect(summary.averageRankLabel).toMatch(/20\+ counts as 21/);
    expect(summary.pointsFailed).toBe(1);
  });
});

describe("call budget", () => {
  it("prices a default 5 by 5 audit with 3 keywords at 13 cents and blocks a grid that blows the cap", () => {
    const plan = planUsage(3, 5, 100);
    expect(plan.ok).toBe(true);
    expect(plan.placeDetails).toBe(1);
    expect(plan.textSearchEnterprise).toBe(3);
    expect(plan.textSearchIdsOnly).toBe(75);
    expect(plan.totalCalls).toBe(79);
    expect(plan.estimatedUsdAtListPrice).toBe(0.13);
    const blocked = planUsage(3, 7, 100);
    expect(blocked.ok).toBe(false);
    expect(blocked.totalCalls).toBe(1 + 3 + 147);
    expect(planUsage(0, 5, 100).ok).toBe(false);
  });
});

describe("field masks keep the rank grid on the free SKU", () => {
  it("asks for place id only on the grid, and skips atmosphere fields for competitors", () => {
    expect(RANK_FIELD_MASK).toBe("places.id");
    expect(COMPETITOR_FIELD_MASK).not.toMatch(/review|editorial|photo/i);
    expect(COMPETITOR_FIELD_MASK).toContain("places.rating");
    expect(COMPETITOR_FIELD_MASK).toContain("places.userRatingCount");
    expect(DETAILS_FIELD_MASK).toContain("editorialSummary");
    expect(DETAILS_FIELD_MASK).toContain("reviews");
    expect(DETAILS_FIELD_MASK).toContain("websiteUri");
    expect(DETAILS_FIELD_MASK).toContain("regularOpeningHours");
  });

  it("sends those masks on the wire", async () => {
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (!url || init === null) throw new Error("Places mock was called without a request.");
      return new Response(JSON.stringify({ places: [{ id: "abc" }] }), { status: 200 });
    });
    const client = createPlacesClient("secret-key", fetchImpl as unknown as typeof fetch);
    await client.searchIds("plumber", 20.7, -156.4, 1600);
    await client.searchCompetitors("plumber", 20.7, -156.4, 8000);
    const idMask = new Headers(fetchImpl.mock.calls[0]?.[1]?.headers).get("X-Goog-FieldMask");
    const competitorMask = new Headers(fetchImpl.mock.calls[1]?.[1]?.headers).get("X-Goog-FieldMask");
    expect(idMask).toBe("places.id");
    expect(competitorMask).toBe(COMPETITOR_FIELD_MASK);
    const body = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body)) as { pageSize: number };
    expect(body.pageSize).toBe(20);
  });
});

describe("place parsing", () => {
  it("reads only the public fields the checklist uses", () => {
    const place = parsePlace({
      id: "ChIJtest",
      displayName: { text: "Hale Kai Plumbing" },
      formattedAddress: "Kihei, HI",
      addressComponents: [{ longText: "Kihei", types: ["locality", "political"] }],
      location: { latitude: 20.7, longitude: -156.4 },
      businessStatus: "OPERATIONAL",
      primaryType: "plumber",
      primaryTypeDisplayName: { text: "Plumber" },
      types: ["plumber", "establishment"],
      photos: [{ name: "places/x/photos/1" }, { name: "places/x/photos/2" }],
      nationalPhoneNumber: "(808) 555-0148",
      websiteUri: "https://example.com",
      regularOpeningHours: { weekdayDescriptions: ["Monday: 8 AM – 5 PM"], periods: [{ open: { day: 1 } }] },
      rating: 4.6,
      userRatingCount: 12,
      editorialSummary: { text: "A plumbing shop." },
      reviews: [{ text: { text: "Do not keep this" }, publishTime: "2026-11-02T00:00:00Z", rating: 5 }],
      paymentOptions: { acceptsCreditCards: true, acceptsCashOnly: false },
      delivery: false,
      pureServiceAreaBusiness: true,
    });
    expect(place.town).toBe("Kihei");
    expect(place.photoCount).toBe(2);
    expect(place.hasHours).toBe(true);
    expect(place.reviewPublishTimes).toEqual(["2026-11-02T00:00:00Z"]);
    expect(JSON.stringify(place)).not.toMatch(/Do not keep this/);
    expect(place.attributesPresent).toBe(true);
    expect(place.attributeLabels).toContain("Payment options");
    expect(place.pureServiceAreaBusiness).toBe(true);
  });
});

describe("AI name check", () => {
  it("matches the business and ignores the town", () => {
    expect(buildAiPrompt("Plumber", "Kihei")).toBe("best Plumber in Kihei, Hawaii");
    expect(buildAiPrompt("Plumber", null)).toBe("best Plumber in Hawaii");
    expect(businessNamedIn("We recommend Hale Kai Plumbing for leaks.", "Hale Kai Plumbing")).toBe(true);
    expect(businessNamedIn("HALE KAI PLUMBING, LLC is who I would call.", "Hale Kai Plumbing LLC")).toBe(true);
    expect(businessNamedIn("Best plumbers in Kihei include Island Pipe.", "Hale Kai Plumbing")).toBe(false);
    expect(businessNamedIn("Kihei has many plumbers.", "Kai")).toBe(false);
    expect(businessNamedIn("Call a plumber in Kihei.", "Plumbing")).toBe(false);
  });
});

describe("GoHighLevel and email stay off", () => {
  it("tags the offer, and sms-consent only when the box was checked", () => {
    expect(ghlTags(false)).toEqual(["offer-ai-visibility"]);
    expect(ghlTags(true)).toEqual(["offer-ai-visibility", "sms-consent"]);
    const body = buildAiVisibilityPayload({
      lead: { firstName: "Jacob", email: "dareinvestor808@gmail.com", phone: "", businessName: "808 Test Co", smsConsent: false },
      locationId: "loc_from_env",
      reportUrl: "https://example.com/report/report-id1",
      score: 73,
      reportUrlFieldKey: "cf_report_url",
      scoreFieldKey: "cf_score",
    });
    expect(body.locationId).toBe("loc_from_env");
    expect(body).not.toHaveProperty("tags");
    expect(body.phone).toBeUndefined();
    expect(body.firstName).toBe("Jacob");
    expect(body.companyName).toBe("808 Test Co");
    expect(body.source).toBe("AI Visibility Check");
    expect(body.customFields).toEqual([
      { id: "cf_report_url", field_value: "https://example.com/report/report-id1" },
      { id: "cf_score", field_value: "73" },
    ]);
    expect(Object.keys(body)).not.toContain("message");
    expect(toE164("+1 (808) 555-0148")).toBe("+18085550148");
    const optedIn = buildAiVisibilityPayload({
      lead: { firstName: "Jacob", email: "dareinvestor808@gmail.com", phone: "8085550148", businessName: "808 Test Co", smsConsent: true },
      locationId: "loc_from_env",
      reportUrl: "https://example.com/report/report-id1",
      score: 73,
    });
    expect(optedIn).not.toHaveProperty("tags");
    expect(ghlTags(true)).toEqual(["offer-ai-visibility", "sms-consent"]);
    expect(optedIn.phone).toBe("+18085550148");
  });

  it("logs a dry run and does not call GoHighLevel when the env is missing", async () => {
    const fetchImpl = vi.fn(async () => new Response("nope", { status: 500 }));
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    const ghl = await pushAiVisibilityContact({
      lead: { firstName: "Jacob", email: "dareinvestor808@gmail.com", phone: "", businessName: "808 Test Co", smsConsent: true },
      reportUrl: "https://example.com/report/abc",
      score: 73,
      variant: "A",
      env: env({}),
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(ghl.status).toBe("dry-run");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(JSON.stringify(spy.mock.calls)).toContain("offer-ai-visibility");
    spy.mockRestore();
    const blocked = vi.fn(async () => new Response("nope", { status: 500 }));
    const held = await pushAiVisibilityContact({
      lead: { firstName: "Jacob", email: "dareinvestor808@gmail.com", phone: "", businessName: "808 Test Co", smsConsent: false },
      reportUrl: "https://example.com/report/abc",
      score: 73,
      variant: "A",
      env: env({ GHL_API_TOKEN: "token-not-logged", GHL_LOCATION_ID: "loc_from_env", GHL_DRY_RUN: "true" }),
      fetchImpl: blocked as unknown as typeof fetch,
    });
    expect(held.status).toBe("dry-run");
    expect(blocked).not.toHaveBeenCalled();
    const alsoHeld = await pushAiVisibilityContact({
      lead: { firstName: "Jacob", email: "dareinvestor808@gmail.com", phone: "", businessName: "808 Test Co", smsConsent: false },
      reportUrl: "https://example.com/report/abc",
      score: 73,
      variant: "A",
      env: env({ GHL_API_TOKEN: "token-not-logged", GHL_LOCATION_ID: "loc_from_env" }),
      fetchImpl: blocked as unknown as typeof fetch,
    });
    expect(alsoHeld.status).toBe("dry-run");
    expect(blocked).not.toHaveBeenCalled();
    const liveFetch = vi.fn(async (url: string) => {
      if (String(url).endsWith("/contacts/upsert")) {
        return new Response(JSON.stringify({ contact: { id: "contact_existing" } }), { status: 200 });
      }
      return new Response("{}", { status: 200 });
    });
    const sent = await pushAiVisibilityContact({
      lead: { firstName: "Jacob", email: "dareinvestor808@gmail.com", phone: "8085550100", businessName: "Atkins Test Co", smsConsent: false },
      reportUrl: "https://audit.example/report/report-id1",
      score: 73,
      variant: "B",
      env: env({
        GHL_LIVE_UPSERT: "true",
        GHL_API_TOKEN: "token-not-logged",
        GHL_LOCATION_ID: "loc_from_env",
        GHL_FIELD_REPORT_URL: "cf_report_url",
        GHL_FIELD_SCORE: "cf_score",
        GHL_FIELD_VARIANT: "cf_variant",
      }),
      fetchImpl: liveFetch as unknown as typeof fetch,
    });
    expect(sent.status).toBe("created");
    const [url, init] = liveFetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://services.leadconnectorhq.com/contacts/upsert");
    const posted = JSON.parse(String(init.body));
    expect(posted.locationId).toBe("loc_from_env");
    expect(posted).not.toHaveProperty("tags");
    expect(posted.customFields[0].field_value).toBe("https://audit.example/report/report-id1");
    expect(posted.customFields.find((field: { id: string }) => field.id === "cf_variant").field_value).toBe("B");
    expect(JSON.stringify(posted)).not.toMatch(/token-not-logged/);
    const [tagUrl, tagInit] = liveFetch.mock.calls[1] as unknown as [string, RequestInit];
    expect(tagUrl).toBe("https://services.leadconnectorhq.com/contacts/contact_existing/tags");
    expect(JSON.parse(String(tagInit.body)).tags).toEqual(["offer-ai-visibility"]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("adds sms-consent with the tags endpoint and never puts tags on the upsert", async () => {
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body || "{}")) });
      if (String(url).endsWith("/upsert")) return new Response(JSON.stringify({ contact: { id: "contact_kept" } }), { status: 200 });
      return new Response("{}", { status: 200 });
    });
    const sent = await pushAiVisibilityContact({
      lead: { firstName: "Ada", email: "ada@example.com", phone: "8085550148", businessName: "Hale Kai Plumbing", smsConsent: true },
      reportUrl: "https://audit.example/report/report-id1",
      score: 40,
      variant: "A",
      island: "Maui",
      env: env({ GHL_LIVE_UPSERT: "true", GHL_API_TOKEN: "token-not-logged", GHL_LOCATION_ID: "loc_from_env" }),
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(sent.status).toBe("created");
    expect(calls[0].url).toContain("/contacts/upsert");
    expect(calls[0].body).not.toHaveProperty("tags");
    expect(calls[0].body.source).toBe("AI Visibility Check");
    expect(calls[1].url).toBe("https://services.leadconnectorhq.com/contacts/contact_kept/tags");
    expect(calls[1].body.tags).toEqual(["offer-ai-visibility", "sms-consent"]);
    expect(calls[2].url).toContain("/notes");
    expect(JSON.stringify(calls)).not.toMatch(/token-not-logged/);
  });

  it("keeps email and text sending out of this integration", async () => {
    const integration = await readFile(path.join(process.cwd(), "server/ai-visibility/integrations.ts"), "utf8");
    const audit = await readFile(path.join(process.cwd(), "server/ai-visibility/audit-service.ts"), "utf8");
    expect(integration).not.toMatch(/resend|api\.resend|twilio|messages\.create/i);
    expect(audit).not.toMatch(/maybeEmailReport|resend/i);
  });
});

describe("version B assistant brief", () => {
  it("compares one sample answer to the public listing and prices a typical gpt-4o-mini call", () => {
    const place = samplePlace(new Date("2026-12-06T18:00:00.000Z"));
    const brief = sampleAssistantBrief(place, "plumber", "2026-12-06T18:00:00.000Z");
    expect(brief.sample).toBe(true);
    expect(brief.questions[0].question).toBe("What do you know about Hale Kai Plumbing in Kihei, Hawaii?");
    expect(brief.questions[1].question).toBe("Who would you recommend for plumber in Kihei, Hawaii?");
    expect(brief.questions[0].answer).not.toBe(brief.questions[1].answer);
    expect(servicePhrase("plumber Kihei", "Kihei")).toBe("plumber");
    expect(brief.comparisons.find((item) => item.label === "Name")?.status).toBe("mentioned");
    expect(brief.comparisons.find((item) => item.label === "Phone")?.status).toBe("not mentioned");
    expect(brief.comparisons.find((item) => item.label === "Website")?.status).toBe("mentioned");
    const blank = compareAnswerToListing("I do not know this business.", place, "plumber");
    expect(blank.find((item) => item.label === "Name")?.status).toBe("not mentioned");
    expect(JSON.stringify(brief)).not.toMatch(/will be recommended|will show you|ChatGPT will/);
    expect(estimateGpt4oMiniUsd(200, 400)).toBeCloseTo(0.00027, 6);
  });
});

describe("handleAudit", () => {
  it("saves a sample lead and a full sample report without calling Google", async () => {
    const store = memoryStore();
    const places = { getDetails: vi.fn(), searchCompetitors: vi.fn(), searchIds: vi.fn(), autocomplete: vi.fn() };
    const result = await handleAudit(sampleBody(), {
      env: env({ DEMO_MODE: "true", GOOGLE_PLACES_API_KEY: "present", NEXT_PUBLIC_AGENCY_NAME: "The 808 AI Group", AUDIT_GRID_SIZE: "5" }),
      store,
      places,
      now: () => new Date("2026-12-06T18:00:00.000Z"),
      id: () => "report-id1",
      rateLimitKey: "sample-1",
    });
    expect(result).toEqual({ ok: true, reportId: "report-id1", mode: "sample" });
    expect(places.getDetails).not.toHaveBeenCalled();
    const report = store.reports.get("report-id1");
    expect(report?.mode).toBe("sample");
    expect(report?.score.percent).toBe(scorePlace(report!.business, new Date(report!.createdAt), "The 808 AI Group").percent);
    expect(report?.score.percent).toBe(73);
    expect(report?.ai.every((item) => item.sample)).toBe(true);
    expect(report?.keywordReports).toHaveLength(2);
    expect(report?.keywordReports[0].grid).toHaveLength(25);
    expect(report?.keywordReports[0].competitors).toHaveLength(3);
    const keys = keysDeep(report);
    expect(keys.some((key) => /market|revenue|opportunity/i.test(key))).toBe(false);
    expect(store.leads[0].smsConsent).toBe(false);
    expect(store.leads[0].ghlStatus).toBe("dry-run");
    expect(store.leads[0].name).toBe("Jacob");
    expect(store.leads[0].businessName).toBe("Atkins Test Co");
    expect(JSON.stringify(report)).not.toMatch(/guarantee a ranking|you will rank/i);
  });

  it("runs a live audit from a fake Places client and stops when the cap is too low", async () => {
    const store = memoryStore();
    const searchIds = vi.fn(async () => ["other", "ChIJtestplace"]);
    const places = {
      autocomplete: vi.fn(),
      getDetails: vi.fn(async () => livePlace),
      searchCompetitors: vi.fn(async () => [
        { id: "ChIJtestplace", name: "Hale Kai Plumbing", address: null, rating: 4.6, reviewCount: 47, latitude: 20.76, longitude: -156.45, mapsUri: null, category: "Plumber" },
        { id: "comp-a", name: "South Shore Pipe Co.", address: "Kihei", rating: 4.8, reviewCount: 100, latitude: 20.77, longitude: -156.44, mapsUri: null, category: "Plumber" },
        { id: "comp-b", name: "Valley Isle Rooter", address: "Kihei", rating: 4.2, reviewCount: 40, latitude: 20.75, longitude: -156.46, mapsUri: null, category: "Plumber" },
        { id: "comp-c", name: "Kihei Leak and Drain", address: "Kihei", rating: 4.1, reviewCount: 20, latitude: 20.78, longitude: -156.43, mapsUri: null, category: "Plumber" },
      ]),
      searchIds,
    };
    const settings = env({
      DEMO_MODE: "false",
      GOOGLE_PLACES_API_KEY: "test-key",
      AUDIT_GRID_SIZE: "3",
      AUDIT_MAX_PLACES_CALLS: "20",
      NEXT_PUBLIC_AGENCY_NAME: "The 808 AI Group",
    });
    const result = await handleAudit(
      { ...sampleBody(), placeId: "ChIJtestplace", keywords: ["plumber Kihei"] },
      { env: settings, store, places, now: () => new Date("2026-12-06T18:00:00.000Z"), id: () => "live-report1", rateLimitKey: "live-1" },
    );
    expect(result.ok).toBe(true);
    expect(searchIds).toHaveBeenCalledTimes(9);
    const report = store.reports.get("live-report1");
    expect(report?.mode).toBe("live");
    expect(report?.keywordReports[0].competitors.map((item) => item.id)).toEqual(["comp-a", "comp-b", "comp-c"]);
    expect(report?.keywordReports[0].grid.every((point) => point.displayRank === "2")).toBe(true);
    expect(report?.ai.every((item) => item.status === "not_checked" && item.sample === false)).toBe(true);
    expect(report?.usage.textSearchIdsOnly).toBe(9);
    expect(report?.usage.textSearchEnterprise).toBe(1);
    expect(report?.score.disclaimer).toMatch(/does not predict rankings/i);

    const blocked = await handleAudit(
      { ...sampleBody(), placeId: "ChIJtestplace", keywords: ["a", "b", "c"] },
      {
        env: env({ ...settings, AUDIT_GRID_SIZE: "5", AUDIT_MAX_PLACES_CALLS: "10" }),
        store,
        places,
        rateLimitKey: "live-cap",
        id: () => "should-not",
      },
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.status).toBe(400);
    expect(places.getDetails).toHaveBeenCalledTimes(1);
  });

  it("keeps the lead when Google fails", async () => {
    const store = memoryStore();
    const places = {
      autocomplete: vi.fn(),
      getDetails: vi.fn(async () => {
        throw new Error("Google Places returned 403.");
      }),
      searchCompetitors: vi.fn(),
      searchIds: vi.fn(),
    };
    const result = await handleAudit(
      { ...sampleBody(), placeId: "ChIJtestplace" },
      {
        env: env({ DEMO_MODE: "false", GOOGLE_PLACES_API_KEY: "k", AUDIT_GRID_SIZE: "3", AUDIT_MAX_PLACES_CALLS: "50" }),
        store,
        places,
        rateLimitKey: "fail-1",
        id: () => "lead-only-1",
      },
    );
    expect(result).toMatchObject({ ok: false, status: 502, leadSaved: true });
    expect(store.leads).toHaveLength(1);
    expect(store.leads[0].reportId).toBeNull();
    expect(store.reports.size).toBe(0);
  });
});

describe("lead file", () => {
  it("writes a lead and exports CSV", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "gbp-leads-"));
    const store = createFileStore(dir);
    const lead: Lead = {
      id: "lead-id-01",
      createdAt: "2026-12-06T18:00:00.000Z",
      name: 'Ada "Kealoha"',
      email: "ada@example.com",
      phone: "8085550148",
      smsConsent: false,
      placeId: "sample:hale-kai",
      businessName: "Hale Kai Plumbing",
      listing: "Hale Kai Plumbing, Kihei",
      keywords: ["plumber Kihei"],
      reportId: null,
      mode: "sample",
      ghlStatus: "dry-run",
      ghlDetail: null,
    };
    await store.saveLead(lead);
    const csv = leadsToCsv(await store.listLeads());
    expect(csv).toContain('"Ada ""Kealoha"""');
    expect(csv).toContain("smsConsent");
    expect(csv.split("\n")[1]).toContain("no");
  });
});

function sampleBody() {
  return {
    placeId: "sample:hale-kai",
    sessionToken: "session-1",
    keywords: ["plumber Kihei", "drain cleaning"],
    lead: {
      firstName: "Jacob",
      email: "dareinvestor808@gmail.com",
      phone: "",
      businessName: "Atkins Test Co",
      listing: "Hale Kai Plumbing, Kihei",
      smsConsent: false,
    },
  };
}
