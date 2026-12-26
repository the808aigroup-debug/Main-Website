export const LIST_PRICES_USD = {
  /** Place Details Enterprise + Atmosphere, per request, above the free cap. */
  placeDetailsEnterpriseAtmosphere: 25 / 1000,
  /** Text Search Enterprise, per request, above the free cap. */
  textSearchEnterprise: 35 / 1000,
  /** Text Search Essentials (IDs Only) is unlimited at no charge. */
  textSearchIdsOnly: 0,
} as const;

export type UsagePlan = {
  ok: boolean;
  reason: string | null;
  keywordCount: number;
  gridSize: number;
  placeDetails: number;
  textSearchEnterprise: number;
  textSearchIdsOnly: number;
  totalCalls: number;
  estimatedUsdAtListPrice: number;
};

export function planUsage(keywordCount: number, gridSize: number, maxCalls: number): UsagePlan {
  const empty = {
    keywordCount,
    gridSize,
    placeDetails: 0,
    textSearchEnterprise: 0,
    textSearchIdsOnly: 0,
    totalCalls: 0,
    estimatedUsdAtListPrice: 0,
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
    placeDetails * LIST_PRICES_USD.placeDetailsEnterpriseAtmosphere +
      textSearchEnterprise * LIST_PRICES_USD.textSearchEnterprise +
      textSearchIdsOnly * LIST_PRICES_USD.textSearchIdsOnly,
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
      estimatedUsdAtListPrice,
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
    estimatedUsdAtListPrice,
  };
}

export function roundUsd(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export const COST_NOTE =
  "List price above Google's free monthly caps, from the Maps Platform pricing page: Place Details Enterprise + Atmosphere is $25 per 1,000, Text Search Enterprise is $35 per 1,000, and Text Search Essentials (IDs Only) is $0. Rank-grid calls use the IDs Only mask so they stay on the free SKU. The first 1,000 Enterprise calls of each SKU each month are $0.";
