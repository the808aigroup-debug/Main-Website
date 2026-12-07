import { Link, useParams } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";
import { useBrand } from "@/brand/BrandProvider";
import NotFound from "@/pages/NotFound";

export default function OfferPage() {
  const brand = useBrand();
  const params = useParams<{ slug: string }>();
  const offer = brand.offers.find((item) => item.slug === params.slug);
  if (!offer) return <NotFound />;
  const others = brand.offers.filter((item) => item.slug !== offer.slug);

  return (
    <SiteFrame title={offer.name}>
      <section className="stm-offer-hero">
        <div className="stm-honey" aria-hidden="true" />
        <p className="stm-index-ghost" aria-hidden="true">
          {offer.index}
        </p>
        <div className="stm-wrap">
          <p className="stm-kicker">
            <i />
            {brand.name} · Trade {offer.index}
          </p>
          <h1>{offer.headline}</h1>
          <p className="stm-lede">{offer.lede}</p>
          <div className="stm-actions">
            <button type="button" className="stm-cta stm-cta-yellow" data-ai-visibility-open>
              See your AI Visibility Report
            </button>
            <Link href="/" className="stm-cta stm-cta-ghost">
              All three trades
            </Link>
          </div>
        </div>
      </section>
      <section className="stm-section">
        <div className="stm-wrap stm-spec">
          <div className="stm-rise">
            <h2>On the ticket.</h2>
            <ul>
              {offer.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
          <aside className="stm-aside stm-rise">
            <p className="stm-kicker">
              <i />
              Shop note
            </p>
            <h2 style={{ fontSize: "48px" }}>{offer.name}</h2>
            <p>{offer.aside}</p>
            <p>No client list on this page. No score we did not earn. The work is the offer.</p>
          </aside>
        </div>
      </section>
      <section className="stm-band">
        <div className="stm-wrap">
          <h2>Claim the profile before you guess.</h2>
          <p>
            The free check is Google or ChatGPT, your pick. The report stays on a link. This page does not send it.
          </p>
          <div className="stm-actions">
            <button type="button" className="stm-cta stm-cta-black" data-ai-visibility-open>
              See your AI Visibility Report
            </button>
          </div>
        </div>
      </section>
      <section className="stm-section">
        <div className="stm-wrap">
          <h2 className="stm-rise">The other trades.</h2>
          <div className="stm-more stm-rise">
            {others.map((item) => (
              <Link key={item.slug} href={`/offers/${item.slug}`}>
                <span>{item.index}</span>
                <strong>{item.nav}</strong>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
