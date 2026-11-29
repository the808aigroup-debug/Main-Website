// Free AI Answer Snapshot form handler.
// Creates or updates a contact in the 808 AI GoHighLevel account, tags it, and saves a note.
// The GoHighLevel token lives only in the Vercel env var GHL_PRIVATE_TOKEN (never in client code).

const GHL_BASE = "https://services.leadconnectorhq.com";
const GHL_VERSION = "2021-07-28";
const DEFAULT_LOCATION_ID = "fuWhnQxnkjsbQF5Sx2Ip"; // The 808 AI Group sub-account (not Sayles Team)
const LEAD_TAG = "808-snapshot-lead";
const CONSENT_TAG = "sms-consent";
const SOURCE = "the808aigroup.com/free-ai-answer-snapshot";

// Other 808 forms that reuse this handler. Unknown or missing form_name = the original Snapshot form.
const FORMS = {
  "chatgpt-business": {
    tag: "808-chatgpt-call-lead",
    source: "the808aigroup.com/chatgpt-business",
    label: "ChatGPT Business Strategy & Setup Call form",
  },
};

const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : "");

function toE164(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return "+1" + digits;
  if (digits.length === 11 && digits.startsWith("1")) return "+" + digits;
  return null;
}

async function ghl(path, token, body) {
  const res = await fetch(GHL_BASE + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      Version: GHL_VERSION,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) {
    const err = new Error("GHL " + path.replace(/[0-9a-zA-Z]{20}/g, ":id") + " failed with " + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  // Same-origin only.
  const origin = req.headers.origin;
  if (origin) {
    let oh = "";
    try { oh = new URL(origin).host; } catch (_) {}
    if (oh !== req.headers.host) return res.status(403).json({ ok: false, error: "forbidden" });
  }

  const b = typeof req.body === "string" ? safeParse(req.body) : req.body || {};

  // Honeypot: bots fill this in. Pretend success, do nothing.
  if (clean(b.company_website, 200)) return res.status(200).json({ ok: true });

  const firstName = clean(b.first_name, 80);
  const businessName = clean(b.business_name, 160);
  const email = clean(b.email, 200).toLowerCase();
  const phoneRaw = clean(b.mobile, 40);
  const consent = b.sms_consent === true || b.sms_consent === "yes";
  const consentText = clean(b.sms_consent_text, 1500);
  const pageUrl = clean(b.form_url, 400);
  const form = FORMS[clean(b.form_name, 40)] || { tag: LEAD_TAG, source: SOURCE, label: "Free AI Answer Snapshot form" };
  const lastName = clean(b.last_name, 80);
  const extras = [
    ["Island", clean(b.island, 40)],
    ["Type of business", clean(b.industry, 80)],
    ["Has a website", clean(b.has_website, 40)],
    ["Website", clean(b.website_url, 300)],
    ["Wants help with", clean(b.goal, 1000)],
    ["UTM", ["utm_source", "utm_medium", "utm_campaign", "utm_content"].map((k) => clean(b[k], 100)).filter(Boolean).join(" / ")],
  ].filter(([, val]) => val);

  if (!firstName || !businessName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: "missing_fields", message: "Please fill in your first name, business name, and a valid email." });
  }
  let phone = null;
  if (phoneRaw) {
    phone = toE164(phoneRaw);
    if (!phone) return res.status(400).json({ ok: false, error: "bad_phone", message: "That mobile number doesn't look right. Use 10 digits, or leave it blank." });
  }
  if (consent && !phone) {
    return res.status(400).json({ ok: false, error: "consent_needs_phone", message: "Add your mobile number to get texts, or uncheck the box. You can still submit without it." });
  }
  if (consent && !consentText) {
    return res.status(400).json({ ok: false, error: "missing_consent_text" });
  }

  const token = process.env.GHL_PRIVATE_TOKEN;
  const locationId = process.env.GHL_LOCATION_ID || DEFAULT_LOCATION_ID;
  if (!token) {
    console.error("GHL_PRIVATE_TOKEN is not set");
    return res.status(503).json({ ok: false, error: "not_configured", message: "This form isn't switched on yet. Please call 808-269-0990." });
  }

  const now = new Date().toISOString();
  const ip = clean(String(req.headers["x-forwarded-for"] || "").split(",")[0], 60);

  try {
    // 1. Create or update the contact (no tags here: the upsert would overwrite existing tags).
    const contactBody = { locationId, firstName, companyName: businessName, email, source: form.source };
    if (lastName) contactBody.lastName = lastName;
    if (phone) contactBody.phone = phone;
    const up = await ghl("/contacts/upsert", token, contactBody);
    const contactId = up && up.contact && up.contact.id;
    if (!contactId) throw new Error("GHL upsert returned no contact id");

    // 2. Add tags (adds to whatever the contact already has).
    const tags = [form.tag];
    if (consent) tags.push(CONSENT_TAG);
    await ghl("/contacts/" + contactId + "/tags", token, { tags });

    // 3. Save a note: every submission, plus the consent record when the box was checked.
    const lines = [
      form.label + " submitted " + now + " (UTC)",
      "Page: " + (pageUrl || form.source),
      ...extras.map(([k, val]) => k + ": " + val),
      "Texting consent: " + (consent ? "YES, box checked by the person" : "NO, box not checked"),
    ];
    if (consent) {
      lines.push("Consent timestamp (UTC): " + now);
      lines.push("Consent text shown: " + consentText);
      if (ip) lines.push("IP address: " + ip);
    }
    await ghl("/contacts/" + contactId + "/notes", token, { body: lines.join("\n") });

    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(String(e && e.message));
    return res.status(502).json({ ok: false, error: "upstream", message: "Something went wrong on our end. Please call 808-269-0990 or try again in a minute." });
  }
}

function safeParse(s) { try { return JSON.parse(s); } catch (_) { return {}; } }
