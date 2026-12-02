// Public-HTML first look for the AI Visibility Snapshot Review.
// No LLM key, no email, no SMS. Fetches the applicant's public homepage only.

const PRIVATE = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|::1|\[::1\])/i;

function clean(v, max) {
  return typeof v === "string" ? v.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : "";
}

function safeParse(s) { try { return JSON.parse(s); } catch (_) { return {}; } }

function normalizeUrl(raw) {
  let u = clean(raw, 300);
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  let parsed;
  try { parsed = new URL(u); } catch (_) { return null; }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (PRIVATE.test(parsed.hostname) || parsed.hostname === "0.0.0.0") return null;
  if (parsed.hostname.endsWith(".local") || parsed.hostname.endsWith(".internal")) return null;
  return parsed.toString();
}

function pick(re, html, i) {
  const m = html.match(re);
  return m && m[i != null ? i : 1] ? m[i != null ? i : 1].replace(/\s+/g, " ").trim() : "";
}

function attr(html, attrName, flags) {
  const re = new RegExp('<meta[^>]+(?:name|property)\\s*=\\s*["\\\']' + attrName + '["\\\'][^>]*>', flags || "i");
  const tag = html.match(re);
  if (!tag) return "";
  const c = tag[0].match(/content\s*=\s*["']([^"']*)["']/i);
  return c ? c[1].replace(/\s+/g, " ").trim() : "";
}

function analyze(html, finalUrl) {
  const title = pick(/<title[^>]*>([^<]{0,200})/i, html);
  const desc = attr(html, "description") || attr(html, "og:description");
  const h1 = pick(/<h1[^>]*>([\s\S]{0,200}?)<\/h1>/i, html).replace(/<[^>]+>/g, "");
  const ogTitle = attr(html, "og:title");
  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const hasSchema = /application\/ld\+json/i.test(html) || /itemtype\s*=\s*["']https?:\/\/schema\.org/i.test(html);
  const hasFaq = /FAQPage|faq/i.test(html);
  const phoneish = /(\+?1[\s.-]*)?\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}/.test(html);
  const mailto = /mailto:/i.test(html);
  const httpsOk = /^https:/i.test(finalUrl);
  const cta = /book|appoint|call|contact|get started|schedule|reserve/i.test(html);

  const checks = [
    { id: "https", label: "Secure website (HTTPS)", pass: httpsOk, detail: httpsOk ? "Your site loads over HTTPS." : "The site did not load over HTTPS." },
    { id: "title", label: "Page title", pass: !!title, detail: title ? "Title: “" + title.slice(0, 120) + "”" : "We didn’t find a page title. AI tools often use this first." },
    { id: "description", label: "Meta description", pass: !!desc, detail: desc ? "Description: “" + desc.slice(0, 160) + "”" : "No meta description found. That’s a short summary AI and search often read." },
    { id: "h1", label: "Clear headline (H1)", pass: !!h1, detail: h1 ? "Headline: “" + h1.slice(0, 120) + "”" : "No main headline found." },
    { id: "mobile", label: "Mobile-ready signal", pass: hasViewport, detail: hasViewport ? "A viewport tag is present (a basic mobile signal)." : "No viewport tag — phones may not display the site correctly." },
    { id: "contact", label: "Phone or email on the page", pass: phoneish || mailto, detail: (phoneish || mailto) ? "We found a phone number or email on the homepage." : "We didn’t clearly find a phone or email on the homepage." },
    { id: "cta", label: "A way to take action", pass: cta, detail: cta ? "The page has language like book, call, or contact." : "We didn’t clearly find a booking or contact call-to-action." },
    { id: "schema", label: "Structured data (helps AI)", pass: hasSchema, detail: hasSchema ? "Structured data is present, which can help AI tools understand the business." : "No schema / structured data spotted on the homepage." },
    { id: "faq", label: "FAQ-style content", pass: hasFaq, detail: hasFaq ? "FAQ-style content showed up, which helps answer customer questions." : "No FAQ content spotted on the homepage." },
  ];
  if (ogTitle) checks.push({ id: "og", label: "Social / Open Graph title", pass: true, detail: "Open Graph title: “" + ogTitle.slice(0, 120) + "”" });

  const passed = checks.filter((c) => c.pass).length;
  const fixes = checks.filter((c) => !c.pass).slice(0, 3).map((c) => ({ title: c.label, why: c.detail, how: "Add this on your homepage so people — and AI tools — can find it." }));
  if (!fixes.length) {
    fixes.push({ title: "Keep listings consistent", why: "Your basics look present on the site.", how: "Make sure your name, phone, hours and town match everywhere they appear online." });
  }
  return { title, desc, h1, finalUrl, passed, total: checks.length, checks, fixes };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  const origin = req.headers.origin;
  if (origin) {
    let oh = "";
    try { oh = new URL(origin).host; } catch (_) {}
    if (oh !== req.headers.host) return res.status(403).json({ ok: false, error: "forbidden" });
  }

  const b = typeof req.body === "string" ? safeParse(req.body) : req.body || {};
  const businessName = clean(b.business_name, 160);
  const town = clean(b.town || b.city, 80);
  const island = clean(b.island, 80);
  const category = clean(b.industry || b.category, 80);
  const url = normalizeUrl(b.website_url);

  const place = [town, island].filter(Boolean).join(", ") || "Hawaii";
  const queries = [
    "Best " + (category || "local business") + " in " + place,
    (category || "business") + " near " + place + " — who do locals recommend?",
    (businessName || "this business") + " " + place,
  ];

  const result = {
    ok: true,
    business_name: businessName,
    place,
    category,
    website_url: url,
    generated_at: new Date().toISOString(),
    mode: "website_basics",
    disclaimer: "This first look is based on your public homepage. It is not a screenshot of the ChatGPT app, and it is not a ranking. A fuller review of how AI answers questions about your business is done by our team — we will not text or email you automatically from this form.",
    queries_to_review: queries,
    snapshot: null,
  };

  if (!url) {
    result.mode = "no_website";
    result.message = "No website was provided, so we couldn’t scan a homepage. Our team will still review how AI answers questions like the ones below for your category and town.";
    return res.status(200).json(result);
  }

  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, {
      signal: ac.signal,
      redirect: "follow",
      headers: { "User-Agent": "808AIGroup-SnapshotPreview/1.0 (+https://www.the808aigroup.com)", Accept: "text/html" },
    });
    clearTimeout(t);
    const finalUrl = r.url || url;
    const ctype = r.headers.get("content-type") || "";
    if (!r.ok || !/html|text|xml/i.test(ctype + " text/html")) {
      result.mode = "fetch_failed";
      result.message = "We couldn’t read that website just now. Your application was still saved, and our team will review it.";
      return res.status(200).json(result);
    }
    const buf = await r.arrayBuffer();
    const html = new TextDecoder("utf-8", { fatal: false }).decode(buf.slice(0, 900000));
    result.snapshot = analyze(html, finalUrl);
    return res.status(200).json(result);
  } catch (e) {
    result.mode = "fetch_failed";
    result.message = "We couldn’t reach that website just now. Your application was still saved, and our team will review it.";
    return res.status(200).json(result);
  }
}
