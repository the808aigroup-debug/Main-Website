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
        <div className="stm-wrap">
          <p className="eyebrow">{brand.name} · Trade {offer.index}</p>
          <h1>{offer.headline}</h1>
          <p>{offer.lede}</p>
          <div className="stm-hero-actions" style={{ justifyContent: "flex-start" }}>
            <button type="button" className="btn-gold" data-ai-visibility-open>
              See your AI Visibility Report
            </button>
            <Link href="/" className="btn-ghost-white">
              Back to the work
            </Link>
          </div>
        </div>
      </section>
      <section className="stm-page">
        <div className="stm-wrap stm-split">
          <div>
            <h2>What is included</h2>
            <ul>
              {offer.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
          <aside className="stm-note">
            <p className="eyebrow">A note</p>
            <h2 style={{ fontSize: "40px", color: "#fff" }}>{offer.name}</h2>
            <p>{offer.aside}</p>
            <p>No client list on this page. No score we did not earn. The work is the offer.</p>
          </aside>
        </div>
      </section>
      <section className="stm-close">
        <h2>Claim the profile before you guess.</h2>
        <p>The free check is Google or ChatGPT, your pick. The report stays on a link. This page does not send it.</p>
        <button type="button" className="btn-gold" data-ai-visibility-open>
          See your AI Visibility Report
        </button>
      </section>
      <section className="stm-page">
        <div className="stm-wrap">
          <h2>The other trades</h2>
          <div className="stm-more">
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
