import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createPlacesClient } from "./places";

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
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  }
}
import { areaLabel, getBrand, isDemoMode, serviceAreas } from "./config";
import { smsConsentText } from "./sms-consent";
import { getStore } from "./store";
import { handleVisibilityCheck } from "./visibility-check";
import { loadReport, renderReportHtml } from "./render-report";

export function publicConfig(env: NodeJS.ProcessEnv = process.env) {
  const brand = getBrand(env);
  return {
    agencyName: brand.name,
    accent: brand.accent,
    ink: brand.ink,
    color: brand.color,
    areaLabel: areaLabel(env),
    areas: serviceAreas(env),
    privacyUrl: env.PRIVACY_URL?.trim() || "/privacy-policy",
    smsTermsUrl: env.SMS_TERMS_URL?.trim() || "/sms-terms",
    consentText: smsConsentText(env),
    demo: isDemoMode(env),
  };
}

export async function postVisibility(
  body: unknown,
  options: { env?: NodeJS.ProcessEnv; origin?: string; rateLimitKey?: string } = {},
) {
  const env = options.env ?? process.env;
  const apiKey = env.GOOGLE_PLACES_API_KEY?.trim();
  const result = await handleVisibilityCheck(body, {
    env,
    store: getStore(),
    places: apiKey ? createPlacesClient(apiKey) : null,
    reportOrigin: options.origin || env.APP_BASE_URL || "",
    rateLimitKey: options.rateLimitKey || "local",
  });
  if (!result.ok) return { status: result.status, json: { ok: false, error: result.error } };
  if (!result.reportId) return { status: 200, json: { ok: true } };
  const origin = (options.origin || env.APP_BASE_URL || "").replace(/\/$/, "");
  const reportUrl = origin ? `${origin}/report/${result.reportId}` : `/report/${result.reportId}`;
  return { status: 200, json: { ok: true, reportId: result.reportId, mode: result.mode, reportUrl } };
}

export async function reportPage(id: string, env: NodeJS.ProcessEnv = process.env) {
  const report = await loadReport(id, env);
  if (!report) return { status: 404, html: renderMissing() };
  return { status: 200, html: renderReportHtml(report, env) };
}

function renderMissing(): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Report not found</title></head><body style="font-family:Inter,system-ui,sans-serif;padding:24px"><h1>That report is not on this server.</h1><p><a href="/">Back to the site</a></p></body></html>`;
}
