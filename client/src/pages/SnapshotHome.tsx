import { Link } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";
import { SALTY_SERVICES } from "@/salty/catalog";

const steps = [
  { n: "1", title: "Tell us the property", body: "Address, timing, and which media you need. Nothing is booked until that is confirmed." },
  { n: "2", title: "We shoot", body: "Photography, video, drone, or a tour, only for the services you asked for." },
  { n: "3", title: "You get the files", body: "Delivery timing is [CONFIRM]. This page does not promise a same-day turnaround." },
];

export default function SnapshotHome() {
  return (
    <SiteFrame>
      <section className="hero" id="top">
        <div className="hero-bg" />
        <div className="hero-scrim" />
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker">Salty Trades Media</p>
            <h1>The work that gets a listing seen</h1>
            <p className="lead">Maui listing photography, cinematic property video, and architectural imagery. A free listing media check shows a sample of how we look at what is already online. It is not a promise of a sale.</p>
            <div className="hero-actions">
              <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
              <Link href="/book" className="btn-ghost-gold">Book a Call</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="band band-navy band-pad" id="approach">
        <div className="container sec-head">
          <p className="eyebrow">Our approach</p>
          <h2>Show the property. Do not invent the result.</h2>
          <p>We photograph and film listings, rentals, interiors, and architecture. Prices, turnaround, and which tour product we deliver are marked [CONFIRM] until they are checked against the current rate card.</p>
        </div>
      </section>

      <section className="band band-cream band-pad" id="services">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">What we shoot</p>
            <h2>Eight ways we show a property</h2>
            <p>These names come from saltytrades.com and the company description. Anything still uncertain is marked [CONFIRM].</p>
          </div>
          <div className="include-grid">
            {SALTY_SERVICES.slice(0, 6).map((item) => (
              <Link key={item.slug} href={`/services/${item.slug}`} className="service-card" style={{ textDecoration: "none" }}>
                <span className="tag">{item.badge || "Service"}</span>
                <h3 style={{ fontSize: 28 }}>{item.name}</h3>
                <p>{item.summary}</p>
              </Link>
            ))}
          </div>
          <p className="center mt"><Link href="/services" className="btn-gold">View all</Link></p>
        </div>
      </section>

      <section className="band band-navy band-pad" id="process">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">How it goes</p>
            <h2>Here is what happens next</h2>
          </div>
          <div className="steps">
            {steps.map((step) => (
              <article key={step.n} className="step">
                <b>{step.n}</b>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band band-cream band-pad" id="check">
        <div className="container" style={{ display: "grid", gap: 28 }}>
          <div className="sec-head">
            <p className="eyebrow">Free listing media check</p>
            <h2>See a sample before you book</h2>
            <p>The check is a labeled sample. It does not crawl a live listing and it does not promise more inquiries.</p>
          </div>
          <div className="center">
            <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
            <p className="mt"><Link href="/listing-media/sample">View the sample report</Link></p>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
