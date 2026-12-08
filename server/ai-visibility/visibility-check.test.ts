import { describe, expect, it, vi } from "vitest";
import { auditSettings } from "./config";
import { planUsage } from "./budget";
import { renderReportHtml } from "./render-report";
import type { AuditReport, Lead } from "./types";
import type { LeadStore } from "./store";
import { handleVisibilityCheck } from "./visibility-check";

function memoryStore(): LeadStore & { reports: Map<string, AuditReport> } {
  const leads: Lead[] = [];
  const reports = new Map<string, AuditReport>();
  return {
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

const form = {
  variant: "A" as const,
  firstName: "Ada",
  email: "ada@example.com",
  phone: "8085550100",
  businessName: "Test Cafe",
  island: "Maui",
  smsConsent: false,
  companyWebsite: "",
};

describe("places budget defaults", () => {
  it("defaults to a 3 by 3 grid and a cap of about 20 calls", () => {
    const settings = auditSettings({});
    expect(settings.gridSize).toBe(3);
    expect(settings.maxCalls).toBe(20);
    const oneKeyword = planUsage(1, settings.gridSize, settings.maxCalls);
    expect(oneKeyword.ok).toBe(true);
    expect(oneKeyword.totalCalls).toBe(11);
    expect(planUsage(2, 3, 20).ok).toBe(false);
  });
});

describe("visibility form", () => {
  it("builds a sample Google report and a sample ChatGPT report without calling Google or emailing", async () => {
    const store = memoryStore();
    const places = { getDetails: vi.fn(), searchCompetitors: vi.fn(), searchIds: vi.fn(), autocomplete: vi.fn(), findPlaces: vi.fn() };
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    const google = await handleVisibilityCheck(form, {
      env: {},
      store,
      places: places as never,
      now: () => new Date("2026-12-06T18:00:00.000Z"),
      id: () => "reportgoogle1",
      rateLimitKey: "vis-a",
    });
    expect(google).toMatchObject({ ok: true, reportId: "reportgoogle1", mode: "sample" });
    expect(places.findPlaces).not.toHaveBeenCalled();
    const googleReport = store.reports.get("reportgoogle1");
    expect(googleReport?.business.name).toBe("Test Cafe");
    expect(googleReport?.variant).toBe("A");
    expect(googleReport?.keywordReports[0].grid).toHaveLength(9);
    expect(spy.mock.calls.map((call) => call.join(" ")).join("\n")).toMatch(/\[places\] report reportgoogle1 calls=0/);

    const chatgpt = await handleVisibilityCheck(
      { ...form, variant: "B", smsConsent: true },
      {
        env: {},
        store,
        places: null,
        now: () => new Date("2026-12-06T18:00:00.000Z"),
        id: () => "reportchatgpt1",
        rateLimitKey: "vis-b",
      },
    );
    expect(chatgpt).toMatchObject({ ok: true, mode: "sample" });
    const briefReport = store.reports.get("reportchatgpt1");
    expect(briefReport?.variant).toBe("B");
    expect(briefReport?.assistantBrief?.sample).toBe(true);
    expect(briefReport?.assistantBrief?.provider).not.toBe("openai");
    const html = renderReportHtml(briefReport!, {});
    expect(html).toContain("Answers vary");
    expect(html).toContain("does not promise a ranking");
    expect(html).toContain("This is an example report. Your real report shows ChatGPT's actual answer, dated.");
    expect(html).toContain("application/ld+json");
    expect(html).toContain('href="/chatgpt-business"');
    expect(html).toContain("Free AI Visibility Report");
    expect(html).toContain('data-ai-visibility-open');
    expect(html).toContain("Book a free ChatGPT call");
    expect(html).not.toMatch(/OPENAI_API_KEY|API key|ChatGPT was not called|you will rank|guarantee a ranking|will be recommended/i);
    spy.mockRestore();
  });
});
