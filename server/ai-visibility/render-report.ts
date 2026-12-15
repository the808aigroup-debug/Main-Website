import { auditSettings, getBrand } from "./config";
import { buildSampleReport } from "./sample";
import { sampleAssistantBrief } from "./assistant-brief";
import { getStore } from "./store";
import type { AssistantBrief, AuditReport, CheckResult, KeywordReport } from "./types";

const SAMPLE_GOOGLE_ID = "sample";
const SAMPLE_CHATGPT_ID = "sample-chatgpt";

export async function loadReport(id: string, env: NodeJS.ProcessEnv = process.env): Promise<AuditReport | null> {
  if (id === SAMPLE_GOOGLE_ID) return sampleGoogle(env);
  if (id === SAMPLE_CHATGPT_ID) return sampleChatGpt(env);
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) return null;
  return getStore().getReport(id);
}

function sampleGoogle(env: NodeJS.ProcessEnv): AuditReport {
  const brand = getBrand(env);
  const settings = auditSettings(env);
  const createdAt = "2026-12-06T18:00:00.000Z";
  return buildSampleReport({
    id: SAMPLE_GOOGLE_ID,
    createdAt,
    keywords: ["plumber Kihei"],
    agencyName: brand.name || "AI Visibility Check",
    bookingUrl: brand.bookingUrl || null,
    gridSize: settings.gridSize,
    radiusMiles: settings.radiusMiles,
    searchRadiusMeters: settings.searchRadiusMeters,
  });
}

function sampleChatGpt(env: NodeJS.ProcessEnv): AuditReport {
  const report = sampleGoogle(env);
  report.id = SAMPLE_CHATGPT_ID;
  report.variant = "B";
  report.keywordReports = [];
  report.assistantBrief = sampleAssistantBrief(report.business, "plumber", report.createdAt);
  report.locationNote = "This is an example report. Your real report shows ChatGPT's actual answer, dated.";
  return report;
}

export function renderReportHtml(report: AuditReport, env: NodeJS.ProcessEnv = process.env): string {
  const brand = getBrand(env);
  const name = brand.name || report.agencyName || "AI Visibility Check";
  const navy = cssColor(brand.color, "#0A1F2D");
  const teal = cssColor(brand.accent, "#16B3A6");
  const ink = cssColor(brand.ink, "#0A1F2D");
  const title = report.variant === "B" ? `What ChatGPT says about ${report.business.name}` : `How Google sees ${report.business.name}`;
  const jsonLd = reportJsonLd(report, title);
  const body = report.variant === "B" ? renderChatGpt(report) : renderGoogle(report);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(metaDescription(report))}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
  :root { --navy:${navy}; --teal:${teal}; --ink:${ink}; --cream:#F7F5F0; --line:#D5E2E8; --muted:#3E5260; --container:1320px; }
  * { box-sizing: border-box; }
  html, body { margin: 0; overflow-x: hidden; background: var(--cream); color: var(--ink); font-family: Inter, system-ui, sans-serif; width: 100%; }
  a { color: inherit; }
  .container { width: min(var(--container), calc(100% - 48px)); margin: 0 auto; }
  header.site-header { background: rgba(10,31,45,.97); color: #fff; width: 100%; box-shadow: 0 2px 30px rgba(0,0,0,.3); backdrop-filter: blur(12px); }
  header.site-header .in { width: min(var(--container), calc(100% - 48px)); margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 16px; height: 72px; }
  .logo-group { display: flex; align-items: center; gap: .75rem; text-decoration: none; color: #fff; }
  .logo-box { width: 38px; height: 38px; display: grid; place-items: center; background: var(--teal); color: var(--navy); font-family: Anton, Impact, sans-serif; font-size: .85rem; }
  .logo-text { display: flex; flex-direction: column; line-height: 1.15; }
  .logo-text strong { font-family: Anton, Impact, sans-serif; font-size: 1rem; font-weight: 400; letter-spacing: .02em; text-transform: uppercase; }
  .logo-text small { font-size: .58rem; letter-spacing: .18em; text-transform: uppercase; color: var(--teal); }
  .nav-links { display: none; align-items: center; gap: 1.5rem; }
  @media (min-width: 768px) { .nav-links { display: flex; } }
  .nav-link { font-size: .8rem; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: #fff; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; }
  .nav-link:hover { color: var(--teal); }
  .nav-chevron { width: 12px; height: 12px; }
  .nav-buttons { display: none; align-items: center; gap: .75rem; }
  @media (min-width: 768px) { .nav-buttons { display: flex; } }
  .btn-gold { display: inline-flex; align-items: center; justify-content: center; background: var(--teal); color: var(--navy); font-size: .72rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; text-decoration: none; padding: .65rem 1.4rem; border: 0; cursor: pointer; }
  .btn-ghost-gold { display: inline-flex; align-items: center; justify-content: center; background: transparent; color: var(--teal); font-size: .72rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; text-decoration: none; padding: .65rem 1.4rem; border: 1.5px solid var(--teal); }
  h1, h2 { font-family: Anton, Impact, sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: .01em; line-height: 1.05; margin: 0; }
  h1 { font-size: clamp(32px, 6vw, 58px); }
  h2 { font-size: clamp(24px, 4vw, 36px); margin: 28px 0 8px; }
  .hero { background: var(--navy); color: #fff; padding: 36px 0 48px; width: 100%; }
  .hero .in { width: min(var(--container), calc(100% - 48px)); margin: 0 auto; }
  .hero p { color: #E7EEF2; max-width: 640px; }
  main { width: 100%; }
  main .in { width: min(var(--container), calc(100% - 48px)); margin: 0 auto; padding: 24px 0 8px; }
  .banner { background: #fff; border-top: 4px solid var(--teal); border-bottom: 4px solid var(--teal); padding: 12px 16px; width: 100%; }
  .score { font-family: Anton, Impact, sans-serif; font-size: 72px; line-height: 1; }
  .grid { display: grid; gap: 12px; }
  .facts { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
  .card, .fact { background: #fff; border: 1px solid var(--line); padding: 14px; overflow-wrap: anywhere; }
  .eyebrow { font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .pass { color: #0A5C68; } .fail { color: #8C3A3A; }
  .heat { display: grid; gap: 4px; width: min(100%, 320px); margin: 12px auto; }
  .cell { aspect-ratio: 1; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: var(--navy); }
  ol { padding-left: 18px; }
  footer { padding: 28px 0 48px; color: var(--muted); font-size: 13px; width: 100%; }
  @media (max-width: 640px) { .container, header.site-header .in, .hero .in, main .in { width: min(var(--container), calc(100% - 24px)); } .score { font-size: 56px; } }
</style>
</head>
<body>
<header class="site-header"><div class="in">
  <a href="/" class="logo-group" aria-label="808 AI Group home">
    <div class="logo-box">808</div>
    <div class="logo-text"><strong>808 AI Group</strong><small>Hawaii's AI Agency</small></div>
  </a>
  <div class="nav-links">
    <a class="nav-link" href="/#services">Services <svg class="nav-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 L6 8 L9.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
    <a class="nav-link" href="/#process">Process</a>
    <a class="nav-link" href="/ai-receptionist-challenge">Challenge</a>
    <a class="nav-link" href="/blog">Blog</a>
    <a class="nav-link" href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW">Contact</a>
  </div>
  <div class="nav-buttons">
    <button type="button" data-ai-visibility-open class="btn-gold">Free AI Visibility Report</button>
    <a href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW" class="btn-ghost-gold">Book a Call</a>
  </div>
</div></header>
<section class="hero"><div class="in">
  <p class="eyebrow" style="color:var(--teal)">${report.variant === "B" ? "ChatGPT report" : "Google listing report"}${report.mode === "sample" ? " · Example" : ""}</p>
  <h1>${esc(report.business.name)}</h1>
  <p>${esc(report.business.formattedAddress || report.business.town || "")}</p>
</div></section>
<main>
  <div class="in">
  ${report.mode === "sample" ? `<p class="banner">${esc(report.locationNote || "This is an example report. It is not a live lookup, and it does not promise a ranking.")}</p>` : ""}
  ${body}
  <footer>
    <p>${esc(name)} did not email or text this report. ${esc(report.score.disclaimer)}</p>
    ${brand.bookingUrl ? `<p><a href="${esc(brand.bookingUrl)}">Book a call</a></p>` : ""}
    <p><button type="button" class="btn-gold" data-ai-visibility-open>Free AI Visibility Report</button></p>
    <p><a href="/chatgpt-business">Want help fixing what this report shows? Book a free ChatGPT call →</a></p>
  </footer>
  </div>
</main>
<script src="/ai-visibility-check.js" defer></script>
</body>
</html>`;
}

function renderGoogle(report: AuditReport): string {
  const checks = report.score.checks.map((item) => checkCard(item)).join("");
  const keywords = report.keywordReports.map((item) => keywordBlock(item, report.grid.size)).join("");
  return `
    <p class="eyebrow">Checklist score</p>
    <p class="score">${report.score.percent}</p>
    <p>${esc(report.score.disclaimer)}</p>
    <h2>What we could read</h2>
    <div class="grid facts">
      ${fact("Phone", report.business.nationalPhoneNumber || "Not listed")}
      ${fact("Website", report.business.websiteUri || "Not listed")}
      ${fact("Rating", report.business.rating == null ? "Not listed" : `${report.business.rating.toFixed(1)} stars`)}
      ${fact("Reviews", report.business.userRatingCount == null ? "Not listed" : String(report.business.userRatingCount))}
      ${fact("Status", report.business.businessStatus || "Not listed")}
    </div>
    <h2>Pass and fail</h2>
    <div class="grid">${checks}</div>
    ${keywords}
    <p>Positions come from Google Places Text Search. They are not an official Google rank, and they do not promise a ranking.</p>
  `;
}

function renderChatGpt(report: AuditReport): string {
  const brief = report.assistantBrief;
  return `
    ${brief ? chatBlock(brief, report.business.name) : `<p>This report does not include a ChatGPT answer.</p>`}
    <h2>Public listing, for comparison</h2>
    <p>This block is the public listing we could read. It is not a ranking.</p>
    <div class="grid facts">
      ${fact("Name", report.business.name)}
      ${fact("Area", report.business.town || "Not listed")}
      ${fact("Phone", report.business.nationalPhoneNumber || "Not on the listing")}
      ${fact("Website", report.business.websiteUri || "Not on the listing")}
    </div>
  `;
}

function chatBlock(brief: AssistantBrief, businessName: string): string {
  const asked = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "Pacific/Honolulu" }).format(new Date(brief.askedOn));
  const answers = brief.questions
    .map((item) => `<article class="card"><h2 style="font-size:22px">${esc(item.question)}</h2><p>${esc(item.answer)}</p></article>`)
    .join("");
  const compared = brief.comparisons
    .map((item) => `<div class="fact"><p class="eyebrow">${esc(item.label)}</p><p><strong>${esc(item.status)}</strong></p><p>${esc(item.listing || "Nothing public to compare.")}</p></div>`)
    .join("");
  return `
    <p class="eyebrow">${brief.sample ? "Example" : "ChatGPT"}</p>
    <h2>What ChatGPT said about ${esc(businessName)}</h2>
    <p>Asked ${esc(asked)} (Hawaii time). <strong>Answers vary.</strong> This is one reply. It does not promise a ranking, and it does not promise that ChatGPT will recommend the business.</p>
    ${brief.sample ? `<p>This is an example report. Your real report shows ChatGPT's actual answer, dated.</p>` : ""}
    <div class="grid">${answers}</div>
    <h2>Did the reply mention the public listing?</h2>
    <div class="grid facts">${compared}</div>
  `;
}

function checkCard(item: CheckResult): string {
  return `<article class="card"><p class="eyebrow ${item.status}">${esc(item.status)} · ${item.weight} pts</p><h2 style="font-size:22px">${esc(item.title)}</h2><p>${esc(item.result)}</p><p>${esc(item.fix)}</p></article>`;
}

function keywordBlock(item: KeywordReport, size: number): string {
  const competitors = item.competitors.map((competitor) => `<li><strong>${esc(competitor.name)}</strong> — ${competitor.rating == null ? "no rating" : `${competitor.rating.toFixed(1)} stars`}</li>`).join("");
  const cells = item.grid
    .map((point) => {
      const tone = point.displayRank === "20+" || point.displayRank === "—" ? "#F8EEEE" : "#E7F6F4";
      return `<div class="cell" style="background:${tone}">${esc(point.displayRank)}</div>`;
    })
    .join("");
  return `
    <h2>${esc(item.keyword)}</h2>
    <p>Average position ${esc(item.averageRankLabel)}. This is a Places snapshot, not a promise about the map pack.</p>
    <ol>${competitors}</ol>
    <div class="heat" style="grid-template-columns:repeat(${size}, minmax(0, 1fr))">${cells}</div>
  `;
}

function fact(label: string, value: string): string {
  return `<div class="fact"><p class="eyebrow">${esc(label)}</p><p>${esc(value)}</p></div>`;
}

function metaDescription(report: AuditReport): string {
  if (report.variant === "B") {
    return `One ChatGPT reply about ${report.business.name}, dated. Answers vary. This does not promise a ranking.`;
  }
  return `A public Google listing checklist for ${report.business.name}. It is not a Google score and it does not promise a ranking.`;
}

function reportJsonLd(report: AuditReport, title: string) {
  const answer = report.assistantBrief?.questions.map((item) => `${item.question} ${item.answer}`).join("\n\n") || report.score.disclaimer;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    datePublished: report.createdAt,
    about: { "@type": "LocalBusiness", name: report.business.name, address: report.business.formattedAddress || undefined },
    articleBody: report.variant === "B" ? `${answer}\n\nAnswers vary. This does not promise a ranking.` : report.score.disclaimer,
  };
}

function cssColor(value: string, fallback: string): string {
  return /^#[0-9A-Fa-f]{3,8}$/.test(value) ? value : fallback;
}

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
