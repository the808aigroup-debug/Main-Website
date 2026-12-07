export type CheckStatus = "pass" | "fail" | "unknown";

export type CheckId =
  | "website"
  | "phone"
  | "hours"
  | "editorial"
  | "primary"
  | "secondary"
  | "photos"
  | "reviewCount"
  | "rating"
  | "recentReviews"
  | "attributes"
  | "businessStatus";

export type CheckResult = {
  id: CheckId;
  title: string;
  weight: number;
  status: CheckStatus;
  checked: string;
  result: string;
  fix: string;
};

export type ScoreReport = {
  percent: number;
  passedWeight: number;
  scoredWeight: number;
  totalWeight: number;
  checks: CheckResult[];
  disclaimer: string;
};

/** Public fields we can actually read from Places API (New). */
export type PublicPlace = {
  id: string;
  name: string;
  formattedAddress: string | null;
  town: string | null;
  latitude: number | null;
  longitude: number | null;
  googleMapsUri: string | null;
  businessStatus: string | null;
  primaryType: string | null;
  primaryTypeDisplayName: string | null;
  types: string[];
  photoCount: number;
  /** True when the API returned its maximum of 10 photo references. */
  photoCountCapped: boolean;
  nationalPhoneNumber: string | null;
  internationalPhoneNumber: string | null;
  websiteUri: string | null;
  weekdayDescriptions: string[];
  hasHours: boolean;
  rating: number | null;
  userRatingCount: number | null;
  editorialSummary: string | null;
  /** publishTime values from the reviews the API returned (at most 5). */
  reviewPublishTimes: string[];
  attributesPresent: boolean;
  attributeLabels: string[];
  pureServiceAreaBusiness: boolean;
};

export type Competitor = {
  id: string;
  name: string;
  address: string | null;
  rating: number | null;
  reviewCount: number | null;
  latitude: number | null;
  longitude: number | null;
  mapsUri: string | null;
  category: string | null;
};

export type GridPoint = {
  row: number;
  col: number;
  latitude: number;
  longitude: number;
  /** 1–20, or null when the listing was outside the results or the search failed. */
  rank: number | null;
  /** "1" … "20", "20+", or "—" when that point could not be searched. */
  displayRank: string;
  error?: string;
};

export type KeywordReport = {
  keyword: string;
  competitors: Competitor[];
  grid: GridPoint[];
  averageRank: number | null;
  averageRankLabel: string;
  pointsChecked: number;
  pointsFailed: number;
};

export type AiProviderId = "openai" | "anthropic" | "gemini" | "perplexity" | "xai";

export type AiCheckStatus = "found" | "not_found" | "not_checked" | "error";

export type AiCheck = {
  provider: AiProviderId;
  label: string;
  status: AiCheckStatus;
  detail: string;
  /** True only on the labeled sample report. Live mode never invents a result. */
  sample: boolean;
};

export type UsageEstimate = {
  placeDetailsEnterpriseAtmosphere: number;
  textSearchEnterprise: number;
  textSearchIdsOnly: number;
  estimatedUsdAtListPrice: number;
  note: string;
};

export type ListingComparison = {
  label: "Name" | "Phone" | "Hours" | "Website" | "Category";
  listing: string;
  status: "mentioned" | "not mentioned" | "not on the listing";
};

export type AssistantBrief = {
  /** A or B reports. Only version B asks an assistant. */
  sample: boolean;
  provider: "openai" | "xai" | "sample";
  model: string | null;
  promptTokens: number | null;
  completionTokens: number | null;
  askedOn: string;
  questions: { question: string; answer: string }[];
  comparisons: ListingComparison[];
};

export type AuditReport = {
  id: string;
  createdAt: string;
  mode: "live" | "sample";
  variant: "A" | "B";
  /** Present only on version B. Version A leaves this null. */
  assistantBrief: AssistantBrief | null;
  business: PublicPlace;
  keywords: string[];
  score: ScoreReport;
  keywordReports: KeywordReport[];
  locationNote: string | null;
  aiPrompt: string;
  ai: AiCheck[];
  bookingUrl: string | null;
  agencyName: string;
  usage: UsageEstimate;
  grid: { size: number; radiusMiles: number; searchRadiusMeters: number };
};

export type Lead = {
  id: string;
  createdAt: string;
  /** First name collected on the form. */
  name: string;
  email: string;
  phone: string;
  smsConsent: boolean;
  placeId: string;
  businessName: string;
  /** Google listing as typed: name and town, or a Maps URL. */
  listing: string;
  /** Area the visitor picked, when the short form collected one. */
  island?: string;
  /** Split-test choice. A is Google, B is ChatGPT. */
  variant?: "A" | "B";
  keywords: string[];
  reportId: string | null;
  mode: "live" | "sample";
  ghlStatus: "pending" | "dry-run" | "created" | "error" | "skipped";
  ghlDetail: string | null;
};

export type AutocompleteSuggestion = {
  placeId: string;
  name: string;
  address: string;
  sample: boolean;
};
