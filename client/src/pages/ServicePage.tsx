import { Link, useParams } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";
import { SALTY_SERVICES, type SaltyService } from "@/salty/catalog";
import NotFound from "@/pages/NotFound";

type Copy = {
  before: string;
  accent: string;
  after: string;
  intro: string;
  cards: { title: string; body: string }[];
};

const COPY: Record<string, Copy> = {
  "listing-photography": {
    before: "Listing photography for",
    accent: "Maui",
    after: "properties",
    intro: "Still photos of a home that is for sale. Interiors, exteriors, and the details a buyer looks at. This page describes the service. It does not promise a faster sale.",
    cards: [
      { title: "Interiors", body: "Rooms as they are prepared for the listing." },
      { title: "Exteriors", body: "The front, the yard, and the approach to the property." },
      { title: "Details", body: "Finishes and features you want a buyer to see." },
    ],
  },
  "vacation-rentals": {
    before: "Vacation rental photos for",
    accent: "Maui",
    after: "stays",
    intro: "Photos for a rental listing, aimed at how the stay is shown to a guest. We photograph the property you book. We do not promise more bookings.",
    cards: [
      { title: "The stay", body: "Living areas, bedrooms, and the spaces a guest uses." },
      { title: "Outdoor space", body: "Lanai, yard, and the view from the property." },
      { title: "Arrival", body: "How the place looks when someone first walks up." },
    ],
  },
  "interior-design": {
    before: "Interior photos for",
    accent: "design",
    after: "work",
    intro: "Still photography of interiors and design projects. The pictures show the space. They are not a review of the designer.",
    cards: [
      { title: "Rooms", body: "Finished rooms, photographed as they stand." },
      { title: "Materials", body: "Surfaces and furnishings you want on record." },
      { title: "Wide and close", body: "A view of the room and a closer frame of a detail." },
    ],
  },
  architecture: {
    before: "Architecture photos of the",
    accent: "building",
    after: "",
    intro: "Photographs of a building or a space, for the architect, the owner, or the listing. The set shows the work. It is not an award or a ranking.",
    cards: [
      { title: "Form", body: "The building from the angles you choose." },
      { title: "Light", body: "How the space reads in the light we shoot." },
      { title: "Context", body: "The building in its setting, when that is part of the job." },
    ],
  },
  "property-video": {
    before: "Property video for",
    accent: "Maui",
    after: "listings",
    intro: "A cinematic video of a property, including a shorter cut for social when that is part of the job. Length and delivery are set when the shoot is booked.",
    cards: [
      { title: "Walkthrough", body: "A moving look through the property." },
      { title: "Short cuts", body: "A shorter version for social, when you ask for one." },
      { title: "The edit", body: "The files we agreed on, sent after the shoot." },
    ],
  },
  "realtor-promotion": {
    before: "Agent video for a",
    accent: "Realtor",
    after: "",
    intro: "A promotion video for a real estate agent. We film the piece you book. We do not promise leads from the video.",
    cards: [
      { title: "On camera", body: "The agent, filmed for the piece you asked for." },
      { title: "The property", body: "Listing footage when the video includes a home." },
      { title: "The cut", body: "One finished video. Extra versions are a separate ask." },
    ],
  },
  "aerial-drone": {
    before: "Aerial photos and",
    accent: "flyovers",
    after: "",
    intro: "Aerial stills and a flyover when a flight is part of the shoot. Where a flight is allowed is decided for that property, not on this page.",
    cards: [
      { title: "Above the roof", body: "The property from overhead." },
      { title: "The lot", body: "Land, neighbors, and the approach, from the air." },
      { title: "A flyover", body: "A short moving shot when that is in the booking." },
    ],
  },
  "virtual-tour": {
    before: "A walkthrough",
    accent: "tour",
    after: "of the property",
    intro: "A tour someone can click through. The format is agreed when you book. This page does not name a specific tour product.",
    cards: [
      { title: "Room to room", body: "A path through the spaces you want shown." },
      { title: "Linked photos", body: "Stills that connect so a viewer can move through." },
      { title: "The file", body: "The tour file we agreed to deliver." },
    ],
  },
};

const steps = [
  { n: "01", title: "Scope", body: "We confirm the property, the access, and which files you need." },
  { n: "02", title: "Plan", body: "We set the time and what is in the shoot before anyone arrives." },
  { n: "03", title: "Shoot", body: "We capture this service. Other media is not added unless you ask." },
  { n: "04", title: "Deliver", body: "You get the files we agreed on. The date is set when you book." },
];

function Hero({ crumb, copy }: { crumb: string; copy: Copy }) {
  return (
    <section className="hero">
      <div className="container">
        <div className="breadcrumbs">
          <Link href="/">Home</Link>
          <span> / </span>
          <Link href="/services">Services</Link>
          <span> / </span>
          <span className="here">{crumb}</span>
        </div>
        <h1>
          {copy.before} <em>{copy.accent}</em> {copy.after}
        </h1>
        <p className="hero-subtext">{copy.intro}</p>
        <div className="hero-cta">
          <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
          <Link href="/book" className="btn-outline">Book a Call</Link>
        </div>
      </div>
    </section>
  );
}

function Body({ service, copy }: { service: SaltyService; copy: Copy }) {
  return (
    <div className="service-page">
      <Hero crumb={service.name} copy={copy} />
      <section className="credential-bar">
        <div className="container credential-grid">
          <div><div className="credential-number">Photos</div><div className="credential-label">Stills</div></div>
          <div><div className="credential-number">Video</div><div className="credential-label">Motion</div></div>
          <div><div className="credential-number">Tours</div><div className="credential-label">Walkthroughs</div></div>
          <div><div className="credential-number">Maui</div><div className="credential-label">Where we shoot</div></div>
        </div>
      </section>
      <section className="how-it-works">
        <div className="container">
          <h2 className="section-heading">How we <em>shoot</em></h2>
          <p className="section-subtext">Four steps, the same on every service page. Nothing here is a price or a delivery promise.</p>
          <div className="process-grid">
            {steps.map((step) => (
              <article key={step.n} className="process-card">
                <b>{step.n}</b>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="quote-section">
        <div className="container">
          <p>The pictures show the property. They are not a promise that it will sell.</p>
        </div>
      </section>
      <section className="use-cases">
        <div className="container">
          <h2 className="section-heading">What this <em>includes</em></h2>
          <p className="section-subtext">{service.summary}</p>
          <div className="use-grid">
            {copy.cards.map((card) => (
              <article key={card.title} className="use-card">
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="notes-section">
        <div className="container">
          <h2 className="section-heading">Client <em>notes</em></h2>
          <p>This demo does not show client quotes, star ratings, or review counts.</p>
        </div>
      </section>
      <section className="faq-section">
        <div className="container">
          <h2 className="section-heading">Questions</h2>
          <div className="faq">
            <details open>
              <summary>What does it cost?</summary>
              <p>Ask about pricing on the call. This page does not list a rate.</p>
            </details>
            <details>
              <summary>When do the files come back?</summary>
              <p>The delivery date is set when the shoot is booked.</p>
            </details>
            <details>
              <summary>Do you promise more showings?</summary>
              <p>No. The media shows the property. It does not promise showings or a sale.</p>
            </details>
          </div>
        </div>
      </section>
      <section className="cta-section" id="contact">
        <div className="container">
          <h2 className="section-heading">Ready when you are</h2>
          <p>Start with the free check, or book a call to talk through the shoot.</p>
          <div className="hero-cta" style={{ marginTop: 24 }}>
            <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
            <Link href="/book" className="btn-outline">Book a Call</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ServicePage() {
  const params = useParams<{ slug: string }>();
  const service = SALTY_SERVICES.find((item) => item.slug === params.slug);
  const copy = service ? COPY[service.slug] : undefined;
  if (!service || !copy) return <NotFound />;
  return (
    <SiteFrame title={service.name}>
      <Body service={service} copy={copy} />
    </SiteFrame>
  );
}

export function ServicesIndex() {
  return (
    <SiteFrame title="Services">
      <div className="service-page">
        <section className="hero">
          <div className="container">
            <div className="breadcrumbs">
              <Link href="/">Home</Link>
              <span> / </span>
              <span className="here">Services</span>
            </div>
            <h1>Eight ways we show a <em>property</em></h1>
            <p className="hero-subtext">Photography, video, aerial work, and a walkthrough tour. Open any service for the same page layout.</p>
            <div className="hero-cta">
              <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
              <Link href="/book" className="btn-outline">Book a Call</Link>
            </div>
          </div>
        </section>
        <section className="use-cases">
          <div className="container use-grid">
            {SALTY_SERVICES.map((item) => (
              <Link key={item.slug} href={`/services/${item.slug}`} className="use-card">
                <h3>{item.name}</h3>
                <p>{item.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
