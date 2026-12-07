import { buildAiPrompt } from "./ai";
import { buildGrid, summarizeRanks } from "./grid";
import { scorePlace } from "./scoring";
import type { AuditReport, AutocompleteSuggestion, Competitor, PublicPlace } from "./types";

export const SAMPLE_PLACE_ID = "sample:hale-kai";

export function sampleSuggestions(input: string): AutocompleteSuggestion[] {
  const query = input.trim().toLowerCase();
  if (query.length < 2) return [];
  const suggestion: AutocompleteSuggestion = {
    placeId: SAMPLE_PLACE_ID,
    name: "Hale Kai Plumbing",
    address: "Kihei, HI · Sample listing",
    sample: true,
  };
  const haystack = "hale kai plumbing kihei plumber plumbing sample";
  const parts = query.split(/\s+/).filter(Boolean);
  if (parts.every((part) => haystack.includes(part))) return [suggestion];
  return [];
}

export function samplePlace(now: Date): PublicPlace {
  const recent = new Date(now.getTime() - 12 * 86_400_000).toISOString();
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
      "Monday: 8:00 AM – 5:00 PM",
      "Tuesday: 8:00 AM – 5:00 PM",
      "Wednesday: 8:00 AM – 5:00 PM",
      "Thursday: 8:00 AM – 5:00 PM",
      "Friday: 8:00 AM – 5:00 PM",
      "Saturday: Closed",
      "Sunday: Closed",
    ],
    hasHours: true,
    rating: 4.6,
    userRatingCount: 47,
    editorialSummary: null,
    reviewPublishTimes: [recent],
    attributesPresent: false,
    attributeLabels: [],
    pureServiceAreaBusiness: true,
  };
}

const COMPETITOR_SEEDS = [
  { name: "South Shore Pipe Co.", rating: 4.8, reviewCount: 126, dLat: 0.012, dLng: 0.008, category: "Plumber" },
  { name: "Valley Isle Rooter", rating: 4.4, reviewCount: 89, dLat: -0.015, dLng: 0.02, category: "Plumber" },
  { name: "Kihei Leak and Drain", rating: 4.1, reviewCount: 34, dLat: 0.008, dLng: -0.018, category: "Plumber" },
];

export function buildSampleReport(args: {
  id: string;
  createdAt: string;
  keywords: string[];
  agencyName: string;
  bookingUrl: string | null;
  gridSize: 3 | 5 | 7;
  radiusMiles: number;
  searchRadiusMeters: number;
}): AuditReport {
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
      pointsFailed: summary.pointsFailed,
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
      note: "Sample mode does not call Google. A live audit at this grid size is priced in the README.",
    },
    grid: { size: args.gridSize, radiusMiles: args.radiusMiles, searchRadiusMeters: args.searchRadiusMeters },
  };
}

function sampleDisplayRank(row: number, col: number, size: number, keywordIndex: number): string {
  const center = (size - 1) / 2;
  const distance = Math.max(Math.abs(row - center), Math.abs(col - center)) + keywordIndex;
  if (distance <= 0) return "2";
  if (distance === 1) return "7";
  return "20+";
}

function sampleCompetitors(business: PublicPlace, keywordIndex: number): Competitor[] {
  const lat = business.latitude ?? 0;
  const lng = business.longitude ?? 0;
  const seeds = keywordIndex % 2 === 0 ? COMPETITOR_SEEDS : [...COMPETITOR_SEEDS].reverse();
  return seeds.map((seed, index) => ({
    id: `sample:competitor-${keywordIndex}-${index}`,
    name: seed.name,
    address: "Kihei, HI · Sample",
    rating: seed.rating,
    reviewCount: seed.reviewCount + keywordIndex * 3,
    latitude: Math.round((lat + seed.dLat) * 1e5) / 1e5,
    longitude: Math.round((lng + seed.dLng) * 1e5) / 1e5,
    mapsUri: null,
    category: seed.category,
  }));
}
