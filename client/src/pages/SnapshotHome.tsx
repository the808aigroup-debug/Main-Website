import { Link } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";
import { useBrand } from "@/brand/BrandProvider";

export default function SnapshotHome() {
  const brand = useBrand();
  const line = brand.marquee.join("  ·  ");

  return (
    <SiteFrame>
      <section className="stm-hero">
        <div className="stm-honey" aria-hidden="true" />
        <div className="stm-spray stm-spray-a" aria-hidden="true" />
        <div className="stm-spray stm-spray-b" aria-hidden="true" />
        <div className="stm-hero-grid">
          <div>
            <p className="stm-kicker">
              <i />
              {brand.heroKicker}
            </p>
            <h1>
              {brand.heroHeadline}
              <span className="stm-accent">{brand.heroAccent}</span>
            </h1>
            <p className="stm-lede">{brand.heroBody}</p>
            <div className="stm-actions">
              <button type="button" className="stm-cta stm-cta-yellow" data-ai-visibility-open>
                See your AI Visibility Report
              </button>
              <a className="stm-cta stm-cta-ghost" href="#offers">
                Three trades
              </a>
            </div>
          </div>
          <aside className="stm-ticket" aria-label="Work order">
            <header>
              <span>Work order</span>
              <span>STM-03</span>
            </header>
            <ol>
              {brand.offers.map((offer) => (
                <li key={offer.slug}>
                  <span>{offer.index}</span>
                  <Link href={`/offers/${offer.slug}`}>{offer.name}</Link>
                </li>
              ))}
            </ol>
            <footer>
              <span>Ink · black / yellow</span>
              <span>Salt on the glass</span>
            </footer>
          </aside>
        </div>
      </section>

      <div className="stm-marquee" aria-hidden="true">
        <div className="stm-marquee-track">
          <span>
            {brand.marquee.map((item) => (
              <b key={item}>{item} ✶</b>
            ))}
          </span>
          <span>
            {brand.marquee.map((item) => (
              <b key={`${item}-2`}>{item} ✶</b>
            ))}
          </span>
        </div>
        <p className="stm-marquee-static">{line}</p>
      </div>

      <section className="stm-section" id="offers">
        <div className="stm-wrap">
          <div className="stm-section-head stm-rise">
            <h2>Three trades. No filler.</h2>
            <p className="stm-note">The same three offers, wearing this shop’s colors. Nothing else is hiding in the menu.</p>
          </div>
          <div className="stm-offers">
            {brand.offers.map((offer) => (
              <Link key={offer.slug} href={`/offers/${offer.slug}`} className="stm-offer stm-rise">
                <span className="stm-offer-index">{offer.index}</span>
                <h3>{offer.name}</h3>
                <p>{offer.summary}</p>
                <span className="stm-offer-go">Open</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="stm-section stm-compare">
        <div className="stm-wrap">
          <div className="stm-rise">
            <p className="stm-kicker">
              <i />
              Google vs ChatGPT
            </p>
            <h2>{brand.compareTitle}</h2>
            <p className="stm-lede">{brand.compareBody}</p>
          </div>
          <div className="stm-doors stm-rise">
            <article className="stm-door stm-door-google">
              <div>
                <p className="stm-kicker">
                  <i />
                  Door A
                </p>
                <h3>{brand.googleTitle}</h3>
                <p>{brand.googleBody}</p>
              </div>
            </article>
            <p className="stm-vs" aria-hidden="true">
              VS
            </p>
            <article className="stm-door stm-door-chat">
              <div>
                <p className="stm-kicker">
                  <i />
                  Door B
                </p>
                <h3>{brand.chatgptTitle}</h3>
                <p>{brand.chatgptBody}</p>
              </div>
            </article>
          </div>
          <div className="stm-actions">
            <button type="button" className="stm-cta stm-cta-yellow" data-ai-visibility-open>
              See your AI Visibility Report
            </button>
          </div>
        </div>
      </section>

      <section className="stm-section">
        <div className="stm-wrap">
          <div className="stm-section-head stm-rise">
            <h2>How the check works.</h2>
            <p className="stm-note">Three steps. The page we save is the deliverable. We do not mail it and we do not text it.</p>
          </div>
          <div className="stm-steps">
            {brand.steps.map((step) => (
              <article key={step.index} className="stm-step stm-rise">
                <span>{step.index}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
