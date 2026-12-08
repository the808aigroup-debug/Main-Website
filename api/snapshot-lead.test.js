import { describe, expect, it } from "vitest";
import {
  FORMS,
  ghlLocationId,
  ghlToken,
  leadTags,
  resolveForm,
  toE164,
  validateLeadPayload,
} from "./snapshot-lead.js";

describe("chatgpt-business lead form", () => {
  it("uses offer-chatgpt-business-profile and never puts tags on the upsert body helpers", () => {
    const form = resolveForm("chatgpt-business");
    expect(form.tag).toBe("offer-chatgpt-business-profile");
    expect(form.requirePhone).toBe(true);
    expect(FORMS["chatgpt-business"].tag).toBe("offer-chatgpt-business-profile");
    expect(leadTags(form, false)).toEqual(["offer-chatgpt-business-profile"]);
    expect(leadTags(form, true)).toEqual(["offer-chatgpt-business-profile", "sms-consent"]);
  });

  it("requires a mobile phone for chatgpt-business and accepts a valid number", () => {
    const missing = validateLeadPayload({
      form_name: "chatgpt-business",
      first_name: "Jacob",
      last_name: "Atkins",
      business_name: "808 Test Co",
      email: "dareinvestor808@gmail.com",
      mobile: "",
      island: "Maui",
      sms_consent: false,
    });
    expect(missing.ok).toBe(false);
    expect(missing.error).toBe("missing_phone");

    const ok = validateLeadPayload({
      form_name: "chatgpt-business",
      first_name: "Jacob",
      last_name: "Atkins",
      business_name: "808 Test Co",
      email: "dareinvestor808@gmail.com",
      mobile: "(808) 555-0148",
      island: "Maui",
      sms_consent: false,
    });
    expect(ok.ok).toBe(true);
    expect(ok.phone).toBe("+18085550148");
    expect(ok.form.tag).toBe("offer-chatgpt-business-profile");
    expect(leadTags(ok.form, false)).not.toContain("sms-consent");
  });

  it("adds sms-consent only when the box was checked", () => {
    const consented = validateLeadPayload({
      form_name: "chatgpt-business",
      first_name: "Ada",
      business_name: "Hale Kai Plumbing",
      email: "ada@example.com",
      mobile: "8085550148",
      sms_consent: true,
      sms_consent_text: "I agree to receive text messages.",
    });
    expect(consented.ok).toBe(true);
    expect(leadTags(consented.form, consented.consent)).toEqual([
      "offer-chatgpt-business-profile",
      "sms-consent",
    ]);
  });

  it("keeps the snapshot form phone optional and uses the snapshot tag", () => {
    const form = resolveForm("anything-else");
    expect(form.tag).toBe("808-snapshot-lead");
    const ok = validateLeadPayload({
      first_name: "Sam",
      business_name: "Island Cafe",
      email: "sam@example.com",
      mobile: "",
      sms_consent: false,
    });
    expect(ok.ok).toBe(true);
    expect(ok.phone).toBeNull();
    expect(ok.form.tag).toBe("808-snapshot-lead");
  });

  it("reads GHL_API_TOKEN and defaults to the 808 location", () => {
    expect(ghlToken({ GHL_API_TOKEN: " api-token " })).toBe("api-token");
    expect(ghlToken({ GHL_PRIVATE_TOKEN: " private " })).toBe("private");
    expect(ghlToken({ GHL_API_TOKEN: "prefer", GHL_PRIVATE_TOKEN: "fallback" })).toBe("prefer");
    expect(ghlLocationId({})).toBe("fuWhnQxnkjsbQF5Sx2Ip");
    expect(ghlLocationId({ GHL_LOCATION_ID: "loc_reseller" })).toBe("loc_reseller");
    expect(toE164("8085550148")).toBe("+18085550148");
  });
});
