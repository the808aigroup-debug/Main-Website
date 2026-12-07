export const OFFER_TAG = "offer-ai-visibility";
export const SMS_TAG = "sms-consent";

export type GhlResult = { status: "dry-run" | "created" | "error"; detail: string | null };

export type AiVisibilityContact = {
  firstName: string;
  email: string;
  phone: string;
  businessName: string;
  smsConsent: boolean;
};

export function ghlTags(smsConsent: boolean): string[] {
  return smsConsent ? [OFFER_TAG, SMS_TAG] : [OFFER_TAG];
}

export function toE164(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (phone.trim().startsWith("+") && digits.length > 0) return `+${digits}`;
  return phone.trim();
}

export type AiVisibilityPayload = {
  firstName: string;
  email: string;
  companyName: string;
  locationId: string;
  source: "AI Visibility Check";
  customFields: { id: string; field_value: string }[];
  phone?: string;
};

/**
 * LeadConnector upsert body. Tags are intentionally absent.
 * Sending `tags` on /contacts/upsert replaces every tag the contact already has.
 * customFields use the field ids from the environment. This does not email or text anyone.
 */
export function buildAiVisibilityPayload(args: {
  lead: AiVisibilityContact;
  locationId: string;
  reportUrl: string;
  score: number;
  reportUrlFieldKey?: string;
  scoreFieldKey?: string;
  variant?: "A" | "B";
  variantFieldKey?: string;
}): AiVisibilityPayload {
  const customFields: { id: string; field_value: string }[] = [];
  if (args.reportUrlFieldKey) customFields.push({ id: args.reportUrlFieldKey, field_value: args.reportUrl });
  if (args.scoreFieldKey) customFields.push({ id: args.scoreFieldKey, field_value: String(args.score) });
  if (args.variantFieldKey && args.variant) customFields.push({ id: args.variantFieldKey, field_value: args.variant });
  const payload: AiVisibilityPayload = {
    firstName: args.lead.firstName.trim(),
    email: args.lead.email.trim(),
    companyName: args.lead.businessName.trim(),
    locationId: args.locationId,
    source: "AI Visibility Check",
    customFields,
  };
  const phone = args.lead.phone.trim();
  if (phone) payload.phone = toE164(phone);
  return payload;
}

export function reportPublicUrl(env: NodeJS.ProcessEnv, origin: string, reportId: string): string {
  const configured = (env.APP_BASE_URL || env.NEXT_PUBLIC_APP_URL || origin || "").trim().replace(/\/$/, "");
  return configured ? `${configured}/report/${reportId}` : `/report/${reportId}`;
}

const GHL_BASE = "https://services.leadconnectorhq.com";

export function ghlToken(env: NodeJS.ProcessEnv): string {
  return env.GHL_API_TOKEN?.trim() || env.GHL_PRIVATE_TOKEN?.trim() || "";
}

/**
 * Live upsert is off unless GHL_LIVE_UPSERT=true.
 * GHL_DRY_RUN=true always wins. This demo branch does not call GoHighLevel
 * just because a token happens to be in the environment.
 * This never sends email or text.
 */
export function ghlUpsertEnabled(env: NodeJS.ProcessEnv): boolean {
  if (env.GHL_DRY_RUN === "true" || env.GHL_DRY_RUN === "1") return false;
  if (env.GHL_LIVE_UPSERT !== "true") return false;
  return Boolean(ghlToken(env) && env.GHL_LOCATION_ID?.trim());
}

/**
 * Upsert the contact only when ghlUpsertEnabled is true.
 * Tags are added with POST /contacts/{id}/tags so existing tags stay.
 * Otherwise log the payload and do not call the network.
 */
export async function pushAiVisibilityContact(args: {
  lead: AiVisibilityContact;
  reportUrl: string;
  score: number;
  variant: "A" | "B";
  island?: string;
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}): Promise<GhlResult> {
  const token = ghlToken(args.env);
  const locationId = args.env.GHL_LOCATION_ID?.trim() || "";
  const tags = ghlTags(args.lead.smsConsent);
  const payload = buildAiVisibilityPayload({
    lead: args.lead,
    locationId,
    reportUrl: args.reportUrl,
    score: args.score,
    reportUrlFieldKey: args.env.GHL_FIELD_REPORT_URL?.trim(),
    scoreFieldKey: args.env.GHL_FIELD_SCORE?.trim(),
    variant: args.variant,
    variantFieldKey: args.env.GHL_FIELD_VARIANT?.trim(),
  });
  if (!ghlUpsertEnabled(args.env)) {
    console.info("[ghl] dry-run", JSON.stringify({ upsert: payload, tags }));
    const detail = token && locationId
      ? "GHL live upsert is off on this demo. Set GHL_LIVE_UPSERT=true to send, and do not set GHL_DRY_RUN."
      : "GHL_API_TOKEN or GHL_LOCATION_ID is not set, so the contact was not sent.";
    return { status: "dry-run", detail };
  }
  const fetchImpl = args.fetchImpl ?? fetch;
  try {
    const upsert = await ghlPost(fetchImpl, token, "/contacts/upsert", payload);
    if (!upsert.ok) return { status: "error", detail: upsert.detail };
    const contactId = contactIdFrom(upsert.data);
    if (!contactId) return { status: "error", detail: "GoHighLevel upsert returned no contact id." };
    const tagged = await ghlPost(fetchImpl, token, `/contacts/${contactId}/tags`, { tags });
    if (!tagged.ok) return { status: "error", detail: tagged.detail };
    const note = await ghlPost(fetchImpl, token, `/contacts/${contactId}/notes`, {
      body: contactNote(args),
    });
    if (!note.ok) return { status: "error", detail: note.detail };
    const missing = [
      args.env.GHL_FIELD_REPORT_URL?.trim() ? "" : "GHL_FIELD_REPORT_URL",
      args.env.GHL_FIELD_SCORE?.trim() ? "" : "GHL_FIELD_SCORE",
      args.env.GHL_FIELD_VARIANT?.trim() ? "" : "GHL_FIELD_VARIANT",
    ].filter(Boolean);
    const detail = missing.length > 0 ? `Contact upserted. Custom field keys not set: ${missing.join(", ")}.` : null;
    return { status: "created", detail };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The request failed.";
    return { status: "error", detail: message.replaceAll(token, "[redacted]").slice(0, 180) };
  }
}

function contactNote(args: {
  lead: AiVisibilityContact;
  reportUrl: string;
  score: number;
  variant: "A" | "B";
  island?: string;
}): string {
  return [
    "AI Visibility Check",
    `Variant: ${args.variant}`,
    `Business: ${args.lead.businessName}`,
    args.island ? `Area: ${args.island}` : "",
    `Score: ${args.score}`,
    `Report: ${args.reportUrl}`,
    `Texting consent: ${args.lead.smsConsent ? "YES, box checked by the person" : "NO, box not checked"}`,
    "This site did not send an email or a text.",
  ]
    .filter(Boolean)
    .join("\n");
}

function contactIdFrom(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const contact = (data as { contact?: { id?: unknown } }).contact;
  return typeof contact?.id === "string" ? contact.id : "";
}

async function ghlPost(
  fetchImpl: typeof fetch,
  token: string,
  path: string,
  body: unknown,
): Promise<{ ok: true; data: unknown } | { ok: false; detail: string }> {
  const response = await fetchImpl(GHL_BASE + path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Version: "2021-07-28",
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  if (!response.ok) {
    const cleaned = text.replaceAll(token, "[redacted]").replace(/\s+/g, " ").slice(0, 180);
    return { ok: false, detail: `GoHighLevel returned ${response.status}. ${cleaned}` };
  }
  if (!text) return { ok: true, data: {} };
  try {
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return { ok: true, data: {} };
  }
}
