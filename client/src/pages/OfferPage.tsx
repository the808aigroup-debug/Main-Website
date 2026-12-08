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
              Free listing media check
            </button>
            <Link href="/book" className="btn-ghost-white">
              Book the Shoot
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
        <h2>Open the free check first.</h2>
        <p>The check is a labeled sample. It does not promise a sale, and this page does not send the report.</p>
        <button type="button" className="btn-gold" data-ai-visibility-open>
          Free listing media check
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
