// Free AI Answer Snapshot form handler.
// This demo logs the payload and does not call GoHighLevel.

const SOURCE = "snapshot-demo/free-ai-answer-snapshot";

const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : "");

function toE164(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return "+1" + digits;
  if (digits.length === 11 && digits.startsWith("1")) return "+" + digits;
  return null;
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

  // This demo never calls GoHighLevel, even when a token is present in the environment.
  console.info("[snapshot-lead] dry-run", JSON.stringify({
    source: SOURCE,
    firstName,
    businessName,
    email,
    phone: phone ? "present" : "",
    consent,
    pageUrl,
  }));
  return res.status(200).json({ ok: true, dryRun: true });
}

function safeParse(s) { try { return JSON.parse(s); } catch (_) { return {}; } }
