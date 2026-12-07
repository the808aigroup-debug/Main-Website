import type { AutocompleteSuggestion, Competitor, PublicPlace } from "./types";

/** Hawaii bounding box. Used as a bias, not a hard fence. */
export const HAWAII_BIAS = {
  rectangle: {
    low: { latitude: 18.91, longitude: -160.25 },
    high: { latitude: 22.24, longitude: -154.8 },
  },
} as const;

/**
 * Place Details field mask. Includes Enterprise + Atmosphere fields
 * (hours, phone, website, rating, reviews, editorial summary, attributes).
 * Review text is discarded after parse; we only keep publishTime.
 */
export const DETAILS_FIELD_MASK = [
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
  "goodForWatchingSports",
].join(",");

/** Text Search Enterprise. No reviews or editorial summary, so not Atmosphere. */
export const COMPETITOR_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.primaryTypeDisplayName",
  "places.googleMapsUri",
].join(",");

/** Text Search Essentials (IDs Only). Free. Order is the rank. */
export const RANK_FIELD_MASK = "places.id";

const BOOLEAN_ATTRIBUTES: Record<string, string> = {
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
  goodForWatchingSports: "Good for watching sports",
};

const OPTION_ATTRIBUTES: Record<string, string> = {
  paymentOptions: "Payment options",
  accessibilityOptions: "Accessibility",
  parkingOptions: "Parking",
};

const PHOTO_API_MAX = 10;

export type PlacesClient = {
  autocomplete(input: string, sessionToken: string): Promise<AutocompleteSuggestion[]>;
  getDetails(placeId: string, sessionToken?: string): Promise<PublicPlace>;
  searchCompetitors(query: string, latitude: number, longitude: number, radiusMeters: number): Promise<Competitor[]>;
  searchIds(query: string, latitude: number, longitude: number, radiusMeters: number): Promise<string[]>;
  /** One Text Search to resolve a business name. Counts as an Enterprise call. */
  findPlaces(query: string): Promise<Competitor[]>;
};

export function createPlacesClient(apiKey: string, fetchImpl: typeof fetch = fetch): PlacesClient {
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
          locationBias: HAWAII_BIAS,
        },
      }).then(parseAutocomplete);
    },
    getDetails(placeId, sessionToken) {
      const query = sessionToken ? `?sessionToken=${encodeURIComponent(sessionToken)}` : "";
      return placesFetch(apiKey, fetchImpl, `places/${encodeURIComponent(placeId)}${query}`, {
        method: "GET",
        fieldMask: DETAILS_FIELD_MASK,
      }).then(parsePlace);
    },
    searchCompetitors(query, latitude, longitude, radiusMeters) {
      return placesFetch(apiKey, fetchImpl, "places:searchText", {
        method: "POST",
        fieldMask: COMPETITOR_FIELD_MASK,
        body: searchBody(query, latitude, longitude, radiusMeters, 10),
      }).then(parseCompetitors);
    },
    searchIds(query, latitude, longitude, radiusMeters) {
      return placesFetch(apiKey, fetchImpl, "places:searchText", {
        method: "POST",
        fieldMask: RANK_FIELD_MASK,
        body: searchBody(query, latitude, longitude, radiusMeters, 20),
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
          locationBias: HAWAII_BIAS,
        },
      }).then(parseCompetitors);
    },
  };
}

function searchBody(textQuery: string, latitude: number, longitude: number, radiusMeters: number, pageSize: number) {
  return {
    textQuery,
    pageSize,
    languageCode: "en",
    regionCode: "us",
    rankPreference: "RELEVANCE",
    locationBias: {
      circle: {
        center: { latitude, longitude },
        radius: radiusMeters,
      },
    },
  };
}

async function placesFetch(
  apiKey: string,
  fetchImpl: typeof fetch,
  path: string,
  options: { method: "GET" | "POST"; fieldMask?: string; body?: unknown },
): Promise<unknown> {
  const headers: Record<string, string> = {
    "X-Goog-Api-Key": apiKey,
    "Content-Type": "application/json",
  };
  if (options.fieldMask) headers["X-Goog-FieldMask"] = options.fieldMask;
  const response = await fetchImpl(`https://places.googleapis.com/v1/${path}`, {
    method: options.method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(safePlacesError(response.status, text, apiKey));
  }
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`Google Places returned ${response.status} with a body we could not read.`);
  }
}

function safePlacesError(status: number, body: string, apiKey: string): string {
  const cleaned = apiKey ? body.replaceAll(apiKey, "[redacted]") : body;
  const compact = cleaned.replace(/\s+/g, " ").slice(0, 180);
  return `Google Places returned ${status}. ${compact}`;
}

export function parseAutocomplete(data: unknown): AutocompleteSuggestion[] {
  const suggestions = asRecord(data).suggestions;
  if (!Array.isArray(suggestions)) return [];
  const out: AutocompleteSuggestion[] = [];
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

export function parsePlace(data: unknown): PublicPlace {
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
  const reviewPublishTimes = reviews
    .map((review) => stringField(asRecord(review).publishTime))
    .filter((value): value is string => Boolean(value));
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
    pureServiceAreaBusiness: raw.pureServiceAreaBusiness === true,
  };
}

export function parseCompetitors(data: unknown): Competitor[] {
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
        category: stringField(asRecord(raw.primaryTypeDisplayName).text),
      },
    ];
  });
}

export function parseIds(data: unknown): string[] {
  const places = asRecord(data).places;
  if (!Array.isArray(places)) return [];
  return places
    .map((item) => stringField(asRecord(item).id))
    .filter((id): id is string => Boolean(id));
}

function readAttributes(raw: Record<string, unknown>): { present: boolean; labels: string[] } {
  const labels: string[] = [];
  let present = false;
  for (const [key, label] of Object.entries(BOOLEAN_ATTRIBUTES)) {
    if (typeof raw[key] === "boolean") {
      present = true;
      if (raw[key] === true) labels.push(label);
    }
  }
  for (const [key, label] of Object.entries(OPTION_ATTRIBUTES)) {
    const value = raw[key];
    if (value && typeof value === "object" && Object.values(value as object).some((item) => typeof item === "boolean")) {
      present = true;
      if (Object.values(value as object).some((item) => item === true)) labels.push(label);
    }
  }
  return { present, labels };
}

function townFromComponents(value: unknown): string | null {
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

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
}

function stringField(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function numberField(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}
