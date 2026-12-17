import type { CheckId, CheckResult, CheckStatus, PublicPlace, ScoreReport } from "./types";

/**
 * Our checklist. Weights are points out of 100.
 * Unknown checks are left out of the percentage so a missing API field
 * is not treated as a failure.
 */
export const CHECK_WEIGHTS: Record<CheckId, number> = {
  website: 10,
  phone: 10,
  hours: 10,
  editorial: 8,
  primary: 10,
  secondary: 8,
  photos: 10,
  reviewCount: 10,
  rating: 8,
  recentReviews: 8,
  attributes: 4,
  businessStatus: 4,
};

export const THRESHOLDS = {
  editorialMinChars: 25,
  photoMin: 5,
  photoApiMax: 10,
  reviewCountMin: 10,
  ratingMin: 4,
  recentReviewDays: 90,
} as const;

export const GENERIC_TYPES = new Set([
  "establishment",
  "point_of_interest",
  "geocode",
  "political",
  "premise",
  "street_address",
  "route",
  "plus_code",
  "locality",
  "sublocality",
  "sublocality_level_1",
  "neighborhood",
  "administrative_area_level_1",
  "administrative_area_level_2",
  "administrative_area_level_3",
  "country",
  "postal_code",
  "postal_code_prefix",
  "colloquial_area",
]);

/** Categories that commonly publish attribute fields on Google. */
export const ATTRIBUTE_CATEGORIES = new Set([
  "restaurant",
  "cafe",
  "bar",
  "bakery",
  "meal_takeaway",
  "meal_delivery",
  "food",
  "lodging",
  "hotel",
  "store",
  "shopping_mall",
  "supermarket",
  "grocery_or_supermarket",
  "night_club",
]);

export function totalWeight(): number {
  return Object.values(CHECK_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
}

export function scoreDisclaimer(agencyName: string): string {
  const who = agencyName.trim();
  const owner = who ? `${who}'s own checklist` : "an in-house checklist";
  return `This percentage is ${owner}. It only counts public fields we can read from the Google Places API. It is not a Google score, and it does not predict rankings.`;
}

export function scorePlace(place: PublicPlace, now: Date, agencyName: string): ScoreReport {
  const checks: CheckResult[] = [
    websiteCheck(place),
    phoneCheck(place),
    hoursCheck(place),
    editorialCheck(place),
    primaryCheck(place),
    secondaryCheck(place),
    photosCheck(place),
    reviewCountCheck(place),
    ratingCheck(place),
    recentReviewsCheck(place, now),
    attributesCheck(place),
    statusCheck(place),
  ];

  const scored = checks.filter((check) => check.status !== "unknown");
  const passed = scored.filter((check) => check.status === "pass");
  const scoredWeight = sumWeights(scored);
  const passedWeight = sumWeights(passed);
  const percent = scoredWeight === 0 ? 0 : Math.round((passedWeight / scoredWeight) * 100);

  return {
    percent,
    passedWeight,
    scoredWeight,
    totalWeight: totalWeight(),
    checks,
    disclaimer: scoreDisclaimer(agencyName),
  };
}

function sumWeights(checks: CheckResult[]): number {
  return checks.reduce((sum, check) => sum + check.weight, 0);
}

function check(
  id: CheckId,
  title: string,
  status: CheckStatus,
  checked: string,
  result: string,
  fix: string,
): CheckResult {
  return { id, title, weight: CHECK_WEIGHTS[id], status, checked, result, fix };
}

function hasWebsite(uri: string | null): boolean {
  if (!uri) return false;
  try {
    const url = new URL(uri);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function websiteCheck(place: PublicPlace): CheckResult {
  const checked = "Whether the public listing includes a website link.";
  const fix = "Add your website in the Google Business Profile editor. It should show on the public listing after Google updates it.";
  if (hasWebsite(place.websiteUri)) {
    let host = place.websiteUri ?? "";
    try {
      host = new URL(place.websiteUri ?? "").host;
    } catch {
      host = place.websiteUri ?? "";
    }
    return check("website", "Website linked", "pass", checked, `A website is linked: ${host}.`, fix);
  }
  return check("website", "Website linked", "fail", checked, "No website link was on the public listing.", fix);
}

function phoneCheck(place: PublicPlace): CheckResult {
  const checked = "Whether the public listing includes a phone number.";
  const fix = "Add a phone number customers can call, and use that same number on your website and truck.";
  const phone = place.nationalPhoneNumber || place.internationalPhoneNumber;
  if (phone) {
    return check("phone", "Phone number", "pass", checked, "A phone number is listed on the public profile.", fix);
  }
  return check("phone", "Phone number", "fail", checked, "No phone number was on the public listing.", fix);
}

function hoursCheck(place: PublicPlace): CheckResult {
  const checked = "Whether regular opening hours were returned for the listing.";
  const fix = "Add your weekly hours. If you serve a whole area, set the hours you actually answer the phone.";
  if (place.hasHours) {
    const days = place.weekdayDescriptions.length;
    const extra = days > 0 ? ` ${days} day line${days === 1 ? "" : "s"} came back.` : "";
    return check("hours", "Opening hours", "pass", checked, `Opening hours are listed.${extra}`, fix);
  }
  return check("hours", "Opening hours", "fail", checked, "No regular hours were on the public listing.", fix);
}

function editorialCheck(place: PublicPlace): CheckResult {
  const checked =
    "Google's public editorial summary. The owner-written profile description is not in this API, so it is not scored.";
  const fix =
    "You cannot type this summary yourself. A clear category, a real website, and steady reviews make one more likely. We did not grade the description in your profile editor, because the public Places API does not return it.";
  const text = place.editorialSummary?.trim() ?? "";
  if (text.length >= THRESHOLDS.editorialMinChars) {
    return check(
      "editorial",
      "Editorial summary",
      "pass",
      checked,
      `Google has published an editorial summary (${text.length} characters).`,
      fix,
    );
  }
  if (text.length > 0) {
    return check(
      "editorial",
      "Editorial summary",
      "fail",
      checked,
      `Google's editorial summary is only ${text.length} characters. The checklist looks for at least ${THRESHOLDS.editorialMinChars}.`,
      fix,
    );
  }
  return check(
    "editorial",
    "Editorial summary",
    "fail",
    checked,
    "Google has not published an editorial summary for this listing.",
    fix,
  );
}

function categoryLabel(place: PublicPlace): string | null {
  return place.primaryTypeDisplayName || (place.primaryType ? humanizeType(place.primaryType) : null);
}

export function humanizeType(type: string): string {
  return type.replace(/_/g, " ");
}

function primaryCheck(place: PublicPlace): CheckResult {
  const checked = "Whether Google returned a primary category for the listing.";
  const fix = "Set a primary category that matches the job you want to be found for.";
  const label = categoryLabel(place);
  if (label) {
    return check("primary", "Primary category", "pass", checked, `Primary category: ${label}.`, fix);
  }
  return check("primary", "Primary category", "fail", checked, "No primary category was returned.", fix);
}

export function specificSecondaryTypes(place: PublicPlace): string[] {
  const primary = place.primaryType;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const type of place.types) {
    if (!type || type === primary || GENERIC_TYPES.has(type) || seen.has(type)) continue;
    seen.add(type);
    out.push(type);
  }
  return out;
}

function secondaryCheck(place: PublicPlace): CheckResult {
  const checked = "Additional place types on the public listing, ignoring generic labels such as establishment.";
  const fix = "Add secondary categories only for services you actually offer.";
  const extra = specificSecondaryTypes(place);
  if (extra.length > 0) {
    return check(
      "secondary",
      "Secondary categories",
      "pass",
      checked,
      `Also listed as: ${extra.map(humanizeType).join(", ")}.`,
      fix,
    );
  }
  return check(
    "secondary",
    "Secondary categories",
    "fail",
    checked,
    "No additional specific category was returned.",
    fix,
  );
}

function photosCheck(place: PublicPlace): CheckResult {
  const checked = `How many photo references the Places API returned. The API stops at ${THRESHOLDS.photoApiMax}, so a larger album looks the same as ${THRESHOLDS.photoApiMax} here.`;
  const fix = "Add recent photos of the work, the crew, and the storefront or vehicle.";
  if (place.photoCount >= THRESHOLDS.photoMin) {
    const cap = place.photoCountCapped
      ? ` ${THRESHOLDS.photoApiMax} is the API maximum, so the real album may be larger.`
      : "";
    return check(
      "photos",
      "Photos",
      "pass",
      checked,
      `${place.photoCount} photos returned, which meets the checklist minimum of ${THRESHOLDS.photoMin}.${cap}`,
      fix,
    );
  }
  return check(
    "photos",
    "Photos",
    "fail",
    checked,
    `${place.photoCount} photo${place.photoCount === 1 ? "" : "s"} returned. The checklist looks for at least ${THRESHOLDS.photoMin}.`,
    fix,
  );
}

function reviewCountCheck(place: PublicPlace): CheckResult {
  const checked = "The public total review count on the listing.";
  const fix = "Ask recent customers for an honest review. Do not buy reviews or screen who you ask.";
  if (place.userRatingCount == null) {
    return check("reviewCount", "Review count", "fail", checked, "No public review count was returned.", fix);
  }
  if (place.userRatingCount >= THRESHOLDS.reviewCountMin) {
    return check(
      "reviewCount",
      "Review count",
      "pass",
      checked,
      `${place.userRatingCount} reviews, at or above the checklist minimum of ${THRESHOLDS.reviewCountMin}.`,
      fix,
    );
  }
  return check(
    "reviewCount",
    "Review count",
    "fail",
    checked,
    `${place.userRatingCount} review${place.userRatingCount === 1 ? "" : "s"}. The checklist looks for at least ${THRESHOLDS.reviewCountMin}.`,
    fix,
  );
}

function ratingCheck(place: PublicPlace): CheckResult {
  const checked = "The public star rating.";
  const fix = "Read recent comments for a pattern you can fix in the business. New reviews are what move the stars.";
  if (place.rating == null) {
    return check("rating", "Star rating", "fail", checked, "No star rating was returned.", fix);
  }
  const stars = place.rating.toFixed(1);
  if (place.rating >= THRESHOLDS.ratingMin) {
    return check("rating", "Star rating", "pass", checked, `${stars} stars.`, fix);
  }
  return check(
    "rating",
    "Star rating",
    "fail",
    checked,
    `${stars} stars. The checklist looks for at least ${THRESHOLDS.ratingMin.toFixed(1)}.`,
    fix,
  );
}

function recentReviewsCheck(place: PublicPlace, now: Date): CheckResult {
  const checked =
    "Publish dates on the reviews Places returned. That sample is at most 5 reviews, not the full history, and it does not include owner replies.";
  const fix =
    "A fresh review helps customers see the business is active. This checklist cannot see reply rate or Google posts. Those live in the profile editor, not in the public Places API.";
  const ages = place.reviewPublishTimes
    .map((iso) => ({ iso, days: daysAgo(now, iso) }))
    .filter((item): item is { iso: string; days: number } => item.days != null);
  if (ages.length > 0) {
    ages.sort((a, b) => a.days - b.days);
    const newest = ages[0];
    const when = newest.iso.slice(0, 10);
    if (newest.days <= THRESHOLDS.recentReviewDays && newest.days >= -1) {
      return check(
        "recentReviews",
        "Recent review activity",
        "pass",
        checked,
        `A returned review was published on ${when}, inside the last ${THRESHOLDS.recentReviewDays} days.`,
        fix,
      );
    }
    return check(
      "recentReviews",
      "Recent review activity",
      "fail",
      checked,
      `The newest returned review is ${when}, older than ${THRESHOLDS.recentReviewDays} days.`,
      fix,
    );
  }
  if ((place.userRatingCount ?? 0) > 0) {
    return check(
      "recentReviews",
      "Recent review activity",
      "unknown",
      checked,
      `The listing shows ${place.userRatingCount} reviews, but this response did not include review dates, so recency was not scored.`,
      fix,
    );
  }
  return check("recentReviews", "Recent review activity", "fail", checked, "No reviews were returned.", fix);
}

function expectsAttributes(place: PublicPlace): boolean {
  const types = [place.primaryType, ...place.types];
  return types.some((type) => type != null && ATTRIBUTE_CATEGORIES.has(type));
}

function attributesCheck(place: PublicPlace): CheckResult {
  const checked = "Public attribute fields such as accessibility, payments, parking, and service options.";
  const fix =
    "Fill in the attributes that fit the business, and skip any that do not apply. Some trades never get these fields from Google. When that happens the check is set aside instead of marked failed.";
  if (place.attributesPresent) {
    const labels = place.attributeLabels.length > 0 ? place.attributeLabels.join(", ") : "fields are present, with the common ones turned off";
    return check("attributes", "Public attributes", "pass", checked, `Attributes returned: ${labels}.`, fix);
  }
  if (!expectsAttributes(place)) {
    return check(
      "attributes",
      "Public attributes",
      "unknown",
      checked,
      "No public attribute fields were returned. This category often has none, so the points were not scored.",
      fix,
    );
  }
  return check(
    "attributes",
    "Public attributes",
    "fail",
    checked,
    "No public attribute fields were returned for a category that usually has them.",
    fix,
  );
}

function statusCheck(place: PublicPlace): CheckResult {
  const checked = "The business status Google publishes, such as operational or closed.";
  const fix = "If you are open, confirm the listing is not marked closed. If you are closed for a stretch, update the hours.";
  if (!place.businessStatus) {
    return check(
      "businessStatus",
      "Business status",
      "unknown",
      checked,
      "No business status was returned, so this was not scored.",
      fix,
    );
  }
  if (place.businessStatus === "OPERATIONAL") {
    return check("businessStatus", "Business status", "pass", checked, "Google marks this listing as operational.", fix);
  }
  const label = place.businessStatus.replace(/_/g, " ").toLowerCase();
  return check("businessStatus", "Business status", "fail", checked, `Google marks this listing as ${label}.`, fix);
}

function daysAgo(now: Date, iso: string): number | null {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return null;
  return (now.getTime() - time) / 86_400_000;
}
