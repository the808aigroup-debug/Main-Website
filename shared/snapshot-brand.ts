/**
 * Snapshot brand. Env wins. Empty env uses the Salty Trades Media demo.
 * Pages read this object. They do not hard-code an agency name.
 */

export type SnapshotOffer = {
  slug: string;
  index: string;
  name: string;
  nav: string;
  summary: string;
  headline: string;
  lede: string;
  points: string[];
  aside: string;
};

export type SnapshotStep = {
  index: string;
  title: string;
  body: string;
};

export type SnapshotBrand = {
  name: string;
  legalName: string;
  shortName: string;
  wordmark: string;
  wordmarkSub: string;
  logoUrl: string;
  color: string;
  accent: string;
  ink: string;
  salt: string;
  signal: string;
  bookingUrl: string;
  siteUrl: string;
  email: string;
  phone: string;
  tagline: string;
  heroKicker: string;
  heroHeadline: string;
  heroAccent: string;
  heroBody: string;
  footerNote: string;
  marquee: string[];
  offers: SnapshotOffer[];
  compareTitle: string;
  compareBody: string;
  googleTitle: string;
  googleBody: string;
  chatgptTitle: string;
  chatgptBody: string;
  steps: SnapshotStep[];
  voiceWidget: boolean;
};

export type EnvLike = Record<string, string | undefined>;

export const SNAPSHOT_DEFAULTS: SnapshotBrand = {
  name: "Salty Trades Media",
  legalName: "Salty Trades Media",
  shortName: "Salty",
  wordmark: "Salty Trades",
  wordmarkSub: "Media",
  logoUrl: "",
  color: "#0B0B0B",
  accent: "#FFD400",
  ink: "#0B0B0B",
  salt: "#F5F3EE",
  signal: "#9BB0B0",
  bookingUrl: "",
  siteUrl: "",
  email: "hello@saltytrades.example",
  phone: "",
  tagline: "Sharp work for businesses that are done whispering.",
  heroKicker: "Salty Trades Media",
  heroHeadline: "Come in loud.",
  heroAccent: "Leave a mark.",
  heroBody:
    "A black-and-yellow shop for four trades: custom websites, an AI voice receptionist, holiday email with a pulse, and a ChatGPT business profile you can actually claim. The free check puts the public Google listing next to one ChatGPT reply. No ranking promises. No borrowed trophies.",
  footerNote:
    "Demo rebrand of a snapshot site for a fictional agency. No client logos, no invented results, and no live phone line on this page.",
  marquee: [
    "Custom websites",
    "AI voice receptionist",
    "Holiday email",
    "ChatGPT business profile",
    "Google vs ChatGPT",
  ],
  offers: [
    {
      slug: "websites",
      index: "01",
      name: "Custom websites",
      nav: "Websites",
      summary: "A site with a spine. Built around the offer, not a theme with the logo swapped.",
      headline: "A site with a spine.",
      lede: "Custom websites for businesses that want the page to sound like them. Structure, type, and a clear next step. The visibility check can sit on the site so a visitor can see Google and ChatGPT side by side.",
      points: [
        "Designed around the offer, then built to read on a phone and on a wide monitor.",
        "Forms stay on this site. This demo does not send email or text from the page.",
        "The AI Visibility Check can open from the header, the hero, or a service page.",
      ],
      aside: "Not a template with a new color poured over it.",
    },
    {
      slug: "voice",
      index: "02",
      name: "AI voice receptionist",
      nav: "Voice",
      summary: "The line gets answered when the shop is on a job, at lunch, or closed.",
      headline: "Someone picks up.",
      lede: "An AI voice receptionist trained on the business’s own hours, services, and booking rules. It takes the calls that used to hit voicemail. This demo does not connect a live number.",
      points: [
        "Answers common questions and offers a next step, including a booking handoff when a calendar is connected.",
        "The words come from the business, not a generic script with the city name swapped.",
        "No phone number is published here. A live line is a later install, not part of this preview.",
      ],
      aside: "The offer is the build. There is nothing to dial on this demo.",
    },
    {
      slug: "holiday-email",
      index: "03",
      name: "Holiday email campaigns",
      nav: "Holiday email",
      summary: "Seasonal mail in the brand’s voice. A sequence, not one blast with tinsel on it.",
      headline: "Holiday mail with bite.",
      lede: "Holiday email campaigns written like the shop talks. A short run for the season: the announcement, the reminder, the last call. No fake open rate and no borrowed list on this page.",
      points: [
        "Copy in the brand voice, for the holiday the business actually runs.",
        "A sequence with a job for each send, not a single newsletter wearing a costume.",
        "This demo does not upload a list or send a message.",
      ],
      aside: "Seasonal, specific, and unwilling to sound like a template.",
    },
    {
      slug: "chatgpt-profile",
      index: "04",
      name: "Claim your ChatGPT business profile",
      nav: "ChatGPT profile",
      summary: "See the Google listing next to one dated ChatGPT reply. Then claim the profile.",
      headline: "Claim the profile.",
      lede: "Claim your ChatGPT business profile starts with a free AI Visibility Check. Pick the Google listing report or one ChatGPT reply. The page is saved with the request. Answers vary. It does not promise that ChatGPT will recommend the business.",
      points: [
        "Google version: a checklist of the public listing. It is not a Google score and it does not predict rankings.",
        "ChatGPT version: one reply, dated. Answers vary. A sample is labeled as a sample.",
        "Claiming the profile means getting the public facts in shape. The report shows the gap. It does not invent a rank.",
      ],
      aside: "Google on one side. One ChatGPT reply on the other.",
    },
  ],
  compareTitle: "Two front doors. One honest look.",
  compareBody:
    "Google is the public listing people scroll. ChatGPT is a single reply, dated, and it changes the next time someone asks. The check shows the one you pick and saves the page. It does not promise a rank, a recommendation, or a flood of calls.",
  googleTitle: "How Google sees you",
  googleBody: "A checklist of the public listing: phone, site, hours, photos, reviews. Not a ranking.",
  chatgptTitle: "What ChatGPT says",
  chatgptBody: "One reply, with the date on it. Answers vary. A sample is marked as a sample.",
  steps: [
    {
      index: "01",
      title: "Name the business",
      body: "Tell us who you are and which area to use. The form is the same for both reports.",
    },
    {
      index: "02",
      title: "Pick a door",
      body: "Google is the public listing. ChatGPT is one dated reply. You choose before we build the page.",
    },
    {
      index: "03",
      title: "Read what we saved",
      body: "The report stays on a link. This site does not email it and does not text it.",
    },
  ],
  voiceWidget: false,
};

const DEFAULT_AREAS = ["Coast", "Harbor", "Inland", "Metro", "Not sure yet"];

export function consentSentence(who: string): string {
  const name = who.trim() || "the business that runs this site";
  return `I agree to receive text messages from ${name} at the mobile number above, including updates about my request, appointment reminders, and occasional offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out at any time or HELP for help. Consent is not a condition of any purchase. Checking this box does not send a text from this website.`;
}

function pick(env: EnvLike, ...keys: string[]): string {
  for (const key of keys) {
    const value = env[key]?.trim();
    if (value) return value;
  }
  return "";
}

function hex(value: string, fallback: string): string {
  return /^#[0-9A-Fa-f]{3,8}$/.test(value) ? value : fallback;
}

export function brandFromEnv(env: EnvLike): SnapshotBrand {
  const base = SNAPSHOT_DEFAULTS;
  const name = pick(env, "AGENCY_NAME", "NEXT_PUBLIC_AGENCY_NAME") || base.name;
  const offers = base.offers.map((offer, index) => ({
    ...offer,
    name: pick(env, `OFFER_${index + 1}_NAME`) || offer.name,
    summary: pick(env, `OFFER_${index + 1}_SUMMARY`) || offer.summary,
    headline: pick(env, `OFFER_${index + 1}_HEADLINE`) || offer.headline,
  }));
  return {
    ...base,
    name,
    legalName: pick(env, "AGENCY_LEGAL_NAME") || name,
    shortName: pick(env, "AGENCY_SHORT_NAME") || base.shortName,
    wordmark: pick(env, "WORDMARK") || base.wordmark,
    wordmarkSub: pick(env, "WORDMARK_SUB") || base.wordmarkSub,
    logoUrl: pick(env, "AGENCY_LOGO_URL", "NEXT_PUBLIC_LOGO_URL"),
    color: hex(pick(env, "BRAND_COLOR", "NEXT_PUBLIC_BRAND_COLOR"), base.color),
    accent: hex(pick(env, "BRAND_ACCENT", "NEXT_PUBLIC_BRAND_ACCENT"), base.accent),
    ink: hex(pick(env, "BRAND_INK", "NEXT_PUBLIC_BRAND_INK"), base.ink),
    salt: hex(pick(env, "BRAND_SALT", "NEXT_PUBLIC_BRAND_SALT"), base.salt),
    signal: hex(pick(env, "BRAND_SIGNAL", "NEXT_PUBLIC_BRAND_SIGNAL"), base.signal),
    bookingUrl: pick(env, "BOOKING_URL", "NEXT_PUBLIC_BOOKING_URL"),
    siteUrl: pick(env, "AGENCY_URL", "NEXT_PUBLIC_AGENCY_URL", "APP_BASE_URL"),
    email: pick(env, "AGENCY_EMAIL") || base.email,
    phone: pick(env, "AGENCY_PHONE"),
    tagline: pick(env, "TAGLINE") || base.tagline,
    heroKicker: pick(env, "HERO_KICKER") || base.heroKicker,
    heroHeadline: pick(env, "HERO_HEADLINE") || base.heroHeadline,
    heroAccent: pick(env, "HERO_ACCENT") || base.heroAccent,
    heroBody: pick(env, "HERO_BODY") || base.heroBody,
    footerNote: pick(env, "FOOTER_NOTE") || base.footerNote,
    offers,
    voiceWidget: env.VOICE_WIDGET_ENABLED === "true",
  };
}

export type SnapshotPublic = SnapshotBrand & {
  areaLabel: string;
  areas: string[];
  privacyUrl: string;
  smsTermsUrl: string;
  consentText: string;
  demo: boolean;
};

export function areasFromEnv(env: EnvLike): string[] {
  const raw = env.SERVICE_AREAS?.trim();
  if (!raw) return DEFAULT_AREAS;
  return raw.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 40);
}

export function areaLabelFromEnv(env: EnvLike): string {
  return env.AREA_LABEL?.trim() || "Region";
}

export function publicBrand(env: EnvLike, extras: { demo: boolean; consentText?: string }): SnapshotPublic {
  const brand = brandFromEnv(env);
  const who = brand.legalName || brand.name;
  return {
    ...brand,
    areaLabel: areaLabelFromEnv(env),
    areas: areasFromEnv(env),
    privacyUrl: env.PRIVACY_URL?.trim() || "/privacy-policy",
    smsTermsUrl: env.SMS_TERMS_URL?.trim() || "/sms-terms",
    consentText: extras.consentText || consentSentence(who),
    demo: extras.demo,
  };
}

export const SNAPSHOT_PUBLIC_FALLBACK: SnapshotPublic = publicBrand({}, { demo: true });
