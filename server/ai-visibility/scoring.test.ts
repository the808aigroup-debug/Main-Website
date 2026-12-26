import { describe, expect, it } from "vitest";
import { CHECK_WEIGHTS, scorePlace, specificSecondaryTypes, THRESHOLDS, totalWeight } from "./scoring";
import type { PublicPlace } from "./types";

const NOW = new Date("2026-12-06T18:00:00.000Z");
const AGENCY = "The 808 AI Group";

function place(overrides: Partial<PublicPlace> = {}): PublicPlace {
  return {
    id: "place-1",
    name: "Hale Kai Plumbing",
    formattedAddress: "1888 Sample Road, Kihei, HI",
    town: "Kihei",
    latitude: 20.76,
    longitude: -156.45,
    googleMapsUri: "https://maps.google.com/?cid=1",
    businessStatus: "OPERATIONAL",
    primaryType: "plumber",
    primaryTypeDisplayName: "Plumber",
    types: ["plumber", "electrician", "establishment", "point_of_interest"],
    photoCount: 8,
    photoCountCapped: false,
    nationalPhoneNumber: "(808) 555-0148",
    internationalPhoneNumber: "+1 808-555-0148",
    websiteUri: "https://halekai-plumbing.example",
    weekdayDescriptions: ["Monday: 8 AM – 5 PM"],
    hasHours: true,
    rating: 4.6,
    userRatingCount: 47,
    editorialSummary: "Family-run plumbing shop serving Kihei and South Maui.",
    reviewPublishTimes: ["2026-11-20T18:00:00.000Z"],
    attributesPresent: true,
    attributeLabels: ["Payment options"],
    pureServiceAreaBusiness: false,
    ...overrides,
  };
}

function byId(report: ReturnType<typeof scorePlace>, id: string) {
  const check = report.checks.find((item) => item.id === id);
  if (!check) throw new Error(`missing ${id}`);
  return check;
}

describe("checklist weights", () => {
  it("adds up to 100 points", () => {
    expect(totalWeight()).toBe(100);
    expect(Object.values(CHECK_WEIGHTS).reduce((sum, weight) => sum + weight, 0)).toBe(100);
  });
});

describe("scorePlace", () => {
  it("scores a complete public profile at 100 and labels the score as ours", () => {
    const report = scorePlace(place(), NOW, AGENCY);
    expect(report.percent).toBe(100);
    expect(report.passedWeight).toBe(100);
    expect(report.scoredWeight).toBe(100);
    expect(report.checks.every((item) => item.status === "pass")).toBe(true);
    expect(report.disclaimer).toMatch(/not a Google score/i);
    expect(report.disclaimer).toMatch(/does not predict rankings/i);
    expect(report.disclaimer).toContain(AGENCY);
  });

  it("fails a blank listing on every check that can be judged, and sets aside status", () => {
    const report = scorePlace(
      place({
        websiteUri: null,
        nationalPhoneNumber: null,
        internationalPhoneNumber: null,
        hasHours: false,
        weekdayDescriptions: [],
        editorialSummary: null,
        primaryType: null,
        primaryTypeDisplayName: null,
        types: [],
        photoCount: 0,
        photoCountCapped: false,
        rating: null,
        userRatingCount: null,
        reviewPublishTimes: [],
        attributesPresent: false,
        attributeLabels: [],
        businessStatus: null,
      }),
      NOW,
      AGENCY,
    );
    const judged = report.checks.filter((item) => item.status !== "unknown");
    expect(judged.every((item) => item.status === "fail")).toBe(true);
    expect(byId(report, "businessStatus").status).toBe("unknown");
    expect(byId(report, "attributes").status).toBe("unknown");
    expect(report.percent).toBe(0);
    expect(report.checks.every((item) => item.fix.length > 0 && item.checked.length > 0)).toBe(true);
  });

  it("drops unknown checks out of the percentage", () => {
    const report = scorePlace(
      place({
        userRatingCount: 40,
        reviewPublishTimes: [],
        attributesPresent: false,
        attributeLabels: [],
        businessStatus: null,
      }),
      NOW,
      AGENCY,
    );
    expect(byId(report, "recentReviews").status).toBe("unknown");
    expect(byId(report, "attributes").status).toBe("unknown");
    expect(byId(report, "businessStatus").status).toBe("unknown");
    const unknownWeight = 8 + 4 + 4;
    expect(report.scoredWeight).toBe(100 - unknownWeight);
    expect(report.percent).toBe(Math.round((report.passedWeight / report.scoredWeight) * 100));
  });

  it("fails a short editorial summary and says the owner description is not in the API", () => {
    const report = scorePlace(place({ editorialSummary: "Too short" }), NOW, AGENCY);
    const editorial = byId(report, "editorial");
    expect(editorial.status).toBe("fail");
    expect(editorial.checked).toMatch(/owner-written/i);
    expect(editorial.checked).toMatch(/not in this API/i);
  });

  it("passes photos at the minimum and says when the API cap is hit", () => {
    expect(byId(scorePlace(place({ photoCount: THRESHOLDS.photoMin - 1 }), NOW, AGENCY), "photos").status).toBe("fail");
    const capped = byId(scorePlace(place({ photoCount: 10, photoCountCapped: true }), NOW, AGENCY), "photos");
    expect(capped.status).toBe("pass");
    expect(capped.result).toMatch(/API maximum/i);
  });

  it("ignores generic types when looking for a secondary category", () => {
    const onlyGeneric = place({ types: ["plumber", "establishment", "point_of_interest"] });
    expect(specificSecondaryTypes(onlyGeneric)).toEqual([]);
    expect(byId(scorePlace(onlyGeneric, NOW, AGENCY), "secondary").status).toBe("fail");
    expect(byId(scorePlace(place(), NOW, AGENCY), "secondary").status).toBe("pass");
  });

  it("scores rating, review count, and review recency from public fields only", () => {
    expect(byId(scorePlace(place({ rating: 3.9 }), NOW, AGENCY), "rating").status).toBe("fail");
    expect(byId(scorePlace(place({ rating: null }), NOW, AGENCY), "rating").status).toBe("fail");
    expect(byId(scorePlace(place({ userRatingCount: 9 }), NOW, AGENCY), "reviewCount").status).toBe("fail");
    expect(byId(scorePlace(place({ userRatingCount: 10 }), NOW, AGENCY), "reviewCount").status).toBe("pass");
    const recent = byId(scorePlace(place({ reviewPublishTimes: ["2026-11-01T00:00:00.000Z"] }), NOW, AGENCY), "recentReviews");
    expect(recent.status).toBe("pass");
    const stale = byId(scorePlace(place({ reviewPublishTimes: ["2026-01-01T00:00:00.000Z"] }), NOW, AGENCY), "recentReviews");
    expect(stale.status).toBe("fail");
    const none = byId(scorePlace(place({ userRatingCount: 0, reviewPublishTimes: [] }), NOW, AGENCY), "recentReviews");
    expect(none.status).toBe("fail");
    expect(byId(scorePlace(place(), NOW, AGENCY), "recentReviews").checked).toMatch(/at most 5/i);
    expect(byId(scorePlace(place(), NOW, AGENCY), "recentReviews").checked).toMatch(/does not include owner replies/i);
  });

  it("fails missing attributes for a restaurant and does not score them for a plumber", () => {
    const restaurant = scorePlace(
      place({
        primaryType: "restaurant",
        primaryTypeDisplayName: "Restaurant",
        types: ["restaurant", "food"],
        attributesPresent: false,
        attributeLabels: [],
      }),
      NOW,
      AGENCY,
    );
    expect(byId(restaurant, "attributes").status).toBe("fail");
    const plumber = scorePlace(place({ attributesPresent: false, attributeLabels: [], primaryType: "plumber", types: ["plumber"] }), NOW, AGENCY);
    expect(byId(plumber, "attributes").status).toBe("unknown");
    const withPayment = scorePlace(place({ attributesPresent: true, attributeLabels: ["Payment options"] }), NOW, AGENCY);
    expect(byId(withPayment, "attributes").status).toBe("pass");
  });

  it("fails a closed listing and a missing website or phone", () => {
    expect(byId(scorePlace(place({ businessStatus: "CLOSED_TEMPORARILY" }), NOW, AGENCY), "businessStatus").status).toBe("fail");
    expect(byId(scorePlace(place({ websiteUri: "not a url" }), NOW, AGENCY), "website").status).toBe("fail");
    expect(byId(scorePlace(place({ nationalPhoneNumber: null, internationalPhoneNumber: null }), NOW, AGENCY), "phone").status).toBe("fail");
    expect(byId(scorePlace(place({ hasHours: false }), NOW, AGENCY), "hours").status).toBe("fail");
  });
});
