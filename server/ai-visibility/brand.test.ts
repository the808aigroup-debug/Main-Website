import { describe, expect, it } from "vitest";
import { getBrand } from "./brand";
import { publicConfig } from "./http";

describe("snapshot brand", () => {
  it("defaults this branch to Salty Trades Media", () => {
    const brand = getBrand({});
    expect(brand.name).toBe("Salty Trades Media");
    expect(brand.legalName).toBe("Salty Trades Media");
    expect(brand.color).toBe("#1A2C30");
    expect(brand.accent).toBe("#3F5C49");
    expect(brand.salt).toBe("#F4EFE6");
    expect(brand.heroHeadline).toBe("Made to be found, and to last.");
    expect(brand.heroAccent).toBe("");
    expect(brand.phone).toBe("(808) 201-6575");
    expect(brand.offers.map((offer) => offer.slug)).toEqual(["websites", "voice", "chatgpt-profile"]);
    expect(brand.offers.map((offer) => offer.index)).toEqual(["01", "02", "03"]);
    expect(brand.heroBody).not.toMatch(/holiday email/i);
    expect(brand.marquee.join(" ")).not.toMatch(/holiday/i);
    expect(brand.voiceWidget).toBe(false);
    expect(brand.bookingUrl).toBe("");
  });

  it("lets env override the name and colors without forking the page", () => {
    const brand = getBrand({
      AGENCY_NAME: "Harbor & Co",
      BRAND_COLOR: "#111111",
      BRAND_ACCENT: "#FFE14A",
      HERO_HEADLINE: "Hold the line.",
    });
    expect(brand.name).toBe("Harbor & Co");
    expect(brand.legalName).toBe("Harbor & Co");
    expect(brand.color).toBe("#111111");
    expect(brand.accent).toBe("#FFE14A");
    expect(brand.heroHeadline).toBe("Hold the line.");
    expect(brand.heroAccent).toBe("");
  });

  it("publishes the brand, the region list, and a consent line with the agency name", () => {
    const config = publicConfig({});
    expect(config.agencyName).toBe("Salty Trades Media");
    expect(config.areas).toEqual(["Coast", "Harbor", "Inland", "Metro", "Not sure yet"]);
    expect(config.areaLabel).toBe("Region");
    expect(config.consentText).toContain("Salty Trades Media");
    expect(config.consentText).toContain("does not send a text");
    expect(JSON.stringify(config)).not.toMatch(/808 AI Group|490-6238|the808aigroup/i);
  });
});
