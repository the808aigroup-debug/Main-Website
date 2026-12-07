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
  report.locationNote = "Sample mode. ChatGPT was not called. The reply below is an illustration.";
  return report;
}

export function renderReportHtml(report: AuditReport, env: NodeJS.ProcessEnv = process.env): string {
  const brand = getBrand(env);
  const name = brand.name || report.agencyName || "AI Visibility Check";
  const navy = cssColor(brand.color, "#0B0B0B");
  const teal = cssColor(brand.accent, "#FFD400");
  const ink = cssColor(brand.ink, "#0B0B0B");
  const salt = cssColor(brand.salt, "#F5F3EE");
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
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Schibsted+Grotesk:wght@400;600;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
  :root { --navy:${navy}; --teal:${teal}; --ink:${ink}; --salt:${salt}; --cream:${salt}; --line:#DDD8CE; --muted:#3A3834; }
  * { box-sizing: border-box; }
  html, body { margin: 0; overflow-x: clip; background: var(--salt); color: var(--ink); font-family: "Schibsted Grotesk", Inter, system-ui, sans-serif; }
  a { color: inherit; }
  .tape { height: 12px; background: repeating-linear-gradient(-45deg, var(--navy) 0 10px, var(--teal) 10px 20px); }
  header.bar { background: var(--navy); color: var(--salt); }
  header.bar .in, main { width: min(960px, calc(100% - 32px)); margin: 0 auto; }
  header.bar .in { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0; flex-wrap: wrap; }
  header.bar button { max-width: 100%; white-space: normal; line-height: 1.2; }
  .brand { font-family: "Bebas Neue", Impact, sans-serif; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; color: var(--salt); font-size: 28px; }
  h1, h2 { font-family: "Bebas Neue", Impact, sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: .02em; line-height: .92; margin: 0; }
  h1 { font-size: clamp(40px, 8vw, 76px); }
  h2 { font-size: clamp(26px, 4vw, 40px); margin: 28px 0 8px; }
  .hero { background: var(--navy); color: var(--salt); padding: 28px 0 40px; position: relative; }
  .hero p { color: #E7E2D8; max-width: 640px; }
  .banner { background: var(--salt); color: var(--ink); border-top: 4px solid var(--teal); border-bottom: 4px solid var(--navy); padding: 12px 16px; }
  .score { display: inline-block; font-family: "Bebas Neue", Impact, sans-serif; font-size: 84px; line-height: .85; background: var(--teal); color: var(--ink); padding: 8px 14px 2px; }
  .grid { display: grid; gap: 12px; }
  .facts { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
  .card, .fact { background: #fff; border: 1px solid var(--line); padding: 14px; overflow-wrap: anywhere; }
  .eyebrow { font-size: 12px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .hero .eyebrow { color: var(--teal); }
  .pass { color: #14532D; } .fail { color: #7F1D1D; }
  .heat { display: grid; gap: 4px; width: min(100%, 320px); margin: 12px auto; }
  .cell { aspect-ratio: 1; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: var(--ink); }
  ol { padding-left: 18px; }
  footer { padding: 28px 0 48px; color: var(--muted); font-size: 14px; }
  button:focus-visible, a:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
  @media (max-width: 640px) { header.bar .in, main { width: min(960px, calc(100% - 24px)); } .score { font-size: 64px; } }
  @media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
</style>
</head>
<body>
<div class="tape" aria-hidden="true"></div>
<header class="bar"><div class="in">
  <a class="brand" href="/">${esc(name)}</a>
  <button type="button" data-ai-visibility-open style="background:var(--teal);color:var(--ink);border:0;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:12px 14px;cursor:pointer;font-family:inherit;">See your AI Visibility Report</button>
</div></header>
<section class="hero"><div class="in" style="width:min(960px, calc(100% - 32px));margin:0 auto;">
  <p class="eyebrow">${report.variant === "B" ? "ChatGPT report" : "Google listing report"} · ${esc(report.mode === "sample" ? "Sample" : "Live")}</p>
  <h1>${esc(report.business.name)}</h1>
  <p>${esc(report.business.formattedAddress || report.business.town || "")}</p>
</div></section>
<main>
  ${report.mode === "sample" ? `<p class="banner"><strong>Sample.</strong> ${esc(report.locationNote || "This page is a preview layout. It is not a live lookup, and it does not promise a ranking.")}</p>` : ""}
  ${body}
  <footer>
    <p>${esc(name)} did not email or text this report. ${esc(report.score.disclaimer)}</p>
    ${brand.bookingUrl ? `<p><a href="${esc(brand.bookingUrl)}">Book a call</a></p>` : ""}
    <p><a href="/llms.txt">llms.txt</a></p>
  </footer>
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
    ${brief ? chatBlock(brief, report.business.name) : `<p>No ChatGPT reply was stored on this report.</p>`}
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
  const who = brief.provider === "openai" && !brief.sample ? "ChatGPT" : "a sample illustration";
  const answers = brief.questions
    .map((item) => `<article class="card"><h2 style="font-size:22px">${esc(item.question)}</h2><p>${esc(item.answer)}</p></article>`)
    .join("");
  const compared = brief.comparisons
    .map((item) => `<div class="fact"><p class="eyebrow">${esc(item.label)}</p><p><strong>${esc(item.status)}</strong></p><p>${esc(item.listing || "Nothing public to compare.")}</p></div>`)
    .join("");
  return `
    <p class="eyebrow">${brief.sample ? "Sample illustration" : "ChatGPT"}</p>
    <h2>What ChatGPT said about ${esc(businessName)}</h2>
    <p>Asked ${esc(asked)} (Hawaii time) of ${esc(who)}. <strong>Answers vary.</strong> This is one reply. It does not promise a ranking, and it does not promise that ChatGPT will recommend the business.</p>
    ${brief.sample ? `<p>ChatGPT was not called. Set OPENAI_API_KEY to store a real reply.</p>` : `<p>Model ${esc(brief.model || "ChatGPT")}.</p>`}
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
      const tone = point.displayRank === "20+" || point.displayRank === "—" ? "#E7E2D8" : "#FFD400";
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
