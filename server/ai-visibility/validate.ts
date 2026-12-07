export type AuditInput = {
  placeId: string;
  sessionToken: string;
  keywords: string[];
  variant: "A" | "B";
  lead: {
    firstName: string;
    email: string;
    phone: string;
    businessName: string;
    listing: string;
    smsConsent: boolean;
  };
};

/** Pull a Google place id out of a Maps link, when the link actually contains one. */
export function placeIdFromListing(value: string): string | null {
  const trimmed = value.trim();
  const query = trimmed.match(/[?&](?:query_place_id|place_id)=([A-Za-z0-9_-]+)/);
  if (query?.[1]) return query[1];
  const embedded = trimmed.match(/\b(ChIJ[A-Za-z0-9_-]{8,})\b/);
  return embedded?.[1] ?? null;
}

export function validateAuditInput(raw: unknown): { ok: true; value: AuditInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Send the business, keywords, and contact details." };
  const body = raw as Record<string, unknown>;
  const placeId = typeof body.placeId === "string" ? body.placeId.trim() : "";
  if (!/^sample:[a-z0-9-]{3,40}$/.test(placeId) && !/^[A-Za-z0-9_-]{8,256}$/.test(placeId)) {
    return { ok: false, error: "Choose a business from the suggestions." };
  }
  const sessionToken = typeof body.sessionToken === "string" ? body.sessionToken.trim().slice(0, 128) : "";
  const variant = body.variant === "B" ? "B" : "A";
  if (!Array.isArray(body.keywords)) return { ok: false, error: "Add at least one keyword." };
  const keywords = body.keywords
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
  if (keywords.length < 1 || keywords.length > 3) return { ok: false, error: "Add 1 to 3 keywords." };
  if (keywords.some((keyword) => keyword.length > 80)) return { ok: false, error: "Keep each keyword under 80 characters." };
  const lead = body.lead;
  if (!lead || typeof lead !== "object") return { ok: false, error: "Add your first name and email." };
  const leadBody = lead as Record<string, unknown>;
  const firstName = typeof leadBody.firstName === "string" ? leadBody.firstName.trim() : "";
  const email = typeof leadBody.email === "string" ? leadBody.email.trim() : "";
  const phone = typeof leadBody.phone === "string" ? leadBody.phone.trim() : "";
  const businessName = typeof leadBody.businessName === "string" ? leadBody.businessName.trim() : "";
  const listing = typeof leadBody.listing === "string" ? leadBody.listing.trim() : "";
  if (firstName.length < 2 || firstName.length > 80) return { ok: false, error: "Add a first name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { ok: false, error: "Add a valid email." };
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7 || phone.length > 40) return { ok: false, error: "That phone number is too short." };
  }
  if (businessName.length < 2 || businessName.length > 160) return { ok: false, error: "Add the business name." };
  if (listing.length < 2 || listing.length > 400) {
    return { ok: false, error: "Add the Google listing name and town, or a Maps link." };
  }
  if (typeof leadBody.smsConsent !== "boolean") {
    return { ok: false, error: "The text-message box has to be sent as checked or unchecked." };
  }
  return {
    ok: true,
    value: {
      placeId,
      sessionToken,
      keywords,
      variant,
      lead: { firstName, email, phone, businessName, listing, smsConsent: leadBody.smsConsent },
    },
  };
}
