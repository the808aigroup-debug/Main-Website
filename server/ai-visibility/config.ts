import { getBrand, type Brand } from "./brand";

export { getBrand };
export type { Brand };

export type PublicConfig = Brand & {
  demo: boolean;
  gridSize: number;
  gridRadiusMiles: number;
};

export function isDemoMode(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.DEMO_MODE === "true") return true;
  return !env.GOOGLE_PLACES_API_KEY?.trim();
}

export type AuditSettings = {
  gridSize: 3 | 5 | 7;
  radiusMiles: number;
  searchRadiusMeters: number;
  competitorRadiusMeters: number;
  maxCalls: number;
  concurrency: number;
};

export function auditSettings(env: NodeJS.ProcessEnv = process.env): AuditSettings {
  return {
    gridSize: gridSizeFrom(env.AUDIT_GRID_SIZE),
    radiusMiles: clamp(numberFrom(env.AUDIT_GRID_RADIUS_MILES, 2), 0.5, 15),
    searchRadiusMeters: clamp(numberFrom(env.AUDIT_GRID_SEARCH_RADIUS_METERS, 1600), 200, 50_000),
    competitorRadiusMeters: clamp(numberFrom(env.AUDIT_COMPETITOR_RADIUS_METERS, 8000), 500, 50_000),
    maxCalls: Math.max(1, Math.round(numberFrom(env.AUDIT_MAX_PLACES_CALLS, 20))),
    concurrency: Math.max(1, Math.round(numberFrom(env.AUDIT_PLACES_CONCURRENCY, 6))),
  };
}

export function serviceAreas(env: NodeJS.ProcessEnv = process.env): string[] {
  const raw = env.SERVICE_AREAS?.trim();
  if (!raw) return ["Oahu", "Maui", "Hawaii Island", "Kauai", "Molokai", "Lanai"];
  return raw.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 40);
}

export function areaLabel(env: NodeJS.ProcessEnv = process.env): string {
  return env.AREA_LABEL?.trim() || "Island";
}

export function getPublicConfig(env: NodeJS.ProcessEnv = process.env): PublicConfig {
  const settings = auditSettings(env);
  return {
    ...getBrand(env),
    demo: isDemoMode(env),
    gridSize: settings.gridSize,
    gridRadiusMiles: settings.radiusMiles,
  };
}

function gridSizeFrom(value: string | undefined): 3 | 5 | 7 {
  const parsed = Number(value);
  if (parsed === 3 || parsed === 5 || parsed === 7) return parsed;
  return 3;
}

function numberFrom(value: string | undefined, fallback: number): number {
  if (value == null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function adminAuthorized(headerToken: string | null, env: NodeJS.ProcessEnv = process.env): boolean {
  const expected = env.ADMIN_EXPORT_TOKEN ?? "";
  if (!expected) return false;
  const got = headerToken ?? "";
  if (got.length !== expected.length) return false;
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= expected.charCodeAt(index) ^ got.charCodeAt(index);
  }
  return mismatch === 0;
}
