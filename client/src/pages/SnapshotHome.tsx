import { Link } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";
import { useBrand } from "@/brand/BrandProvider";

const steps = [
  { index: "01", title: "A conversation", body: "We talk through the business and which of the three trades should come first." },
  { index: "02", title: "A written plan", body: "You get the order of work in plain language, before anything is built." },
  { index: "03", title: "The build", body: "The site, the voice, or the profile work, scoped to what we agreed." },
  { index: "04", title: "The check", body: "The free AI Visibility Check stays open: the Google listing, or one dated ChatGPT reply." },
];

export default function SnapshotHome() {
  const brand = useBrand();

  return (
    <SiteFrame>
      <section className="stm-hero">
        <div className="stm-grain" aria-hidden="true" />
        <div className="stm-hero-copy">
          <p className="stm-kicker"><i />{brand.heroKicker}</p>
          <h1>{brand.heroHeadline}</h1>
          <p className="stm-lede">{brand.heroBody}</p>
          <div className="stm-actions">
            <button type="button" className="stm-cta stm-cta-fill" data-ai-visibility-open>
              See your AI Visibility Report
            </button>
            <button type="button" className="stm-cta stm-cta-soft" data-ai-visibility-open>
              Claim your ChatGPT profile
            </button>
            <a className="stm-cta stm-cta-line" href="#services">The three trades</a>
          </div>
        </div>
        <div className="stm-hero-band">
          {brand.offers.map((offer) => (
            <Link key={offer.slug} href={`/offers/${offer.slug}`}>{offer.nav}</Link>
          ))}
        </div>
        <p className="stm-scroll">Scroll</p>
      </section>

      <section className="stm-mission">
        <div className="stm-grain" aria-hidden="true" />
        <div className="stm-wrap">
          <p className="stm-kicker"><i />Our approach</p>
          <h2>Three trades, done with care.</h2>
          <p>
            We are not here to invent a crowd or a score. We build a site with a point of view, a voice that picks up, and a profile you can claim after you see how Google and ChatGPT read the business.
          </p>
        </div>
      </section>

      <section className="stm-section" id="services">
        <div className="stm-wrap">
          <p className="stm-kicker"><i />What we build</p>
          <h2>Three ways the work shows up.</h2>
          <p className="stm-intro">The same three offers, on the same kind of page. Nothing else is hiding in the menu.</p>
          <div className="stm-cards">
            {brand.offers.map((offer) => (
              <Link key={offer.slug} href={`/offers/${offer.slug}`} className="stm-card stm-rise">
                <span>{offer.index}</span>
                <h3>{offer.name}</h3>
                <p>{offer.summary}</p>
                <em>Read the trade</em>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="stm-quote">
        <div className="stm-grain" aria-hidden="true" />
        <p>The grain should show. That is the point of the work.</p>
      </section>

      <section className="stm-section" id="process">
        <div className="stm-wrap">
          <p className="stm-kicker"><i />How it goes</p>
          <h2>Here is what happens next.</h2>
          <div className="stm-steps">
            {steps.map((step) => (
              <article key={step.index} className="stm-step stm-rise">
                <span>{step.index}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="stm-close">
        <div className="stm-grain" aria-hidden="true" />
        <h2>When you want a clear look.</h2>
        <p>The check is free. It saves a page and does not email or text it. If you would rather talk, the line below is a real number for this demo.</p>
        <div className="stm-actions">
          <button type="button" className="stm-cta stm-cta-fill" data-ai-visibility-open>
            See your AI Visibility Report
          </button>
          {brand.phone ? <a className="stm-phone" href={`tel:+1${brand.phone.replace(/\D/g, "")}`}>{brand.phone}</a> : null}
        </div>
      </section>
    </SiteFrame>
  );
}
