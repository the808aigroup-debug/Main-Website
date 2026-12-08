import { Link, useParams } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";
import { SALTY_SERVICES } from "@/salty/catalog";
import NotFound from "@/pages/NotFound";

export default function ServicePage() {
  const params = useParams<{ slug: string }>();
  const service = SALTY_SERVICES.find((item) => item.slug === params.slug);
  if (!service) return <NotFound />;
  return (
    <SiteFrame title={service.name}>
      <div className="crumbs">
        <div className="container">
          <Link href="/">Home</Link>
          {" / "}
          <Link href="/services">Services</Link>
          {" / "}
          <span className="here">{service.name}</span>
        </div>
      </div>
      <section className="svc-hero">
        <div className="container">
          <p className="eyebrow">{service.badge || "Service"}</p>
          <h1>{service.name}</h1>
          <p style={{ maxWidth: 640, color: "#4C5D6B", fontSize: 18, lineHeight: 1.6 }}>{service.summary}</p>
          {service.confirm ? <p style={{ color: "#7A5B10" }}>[CONFIRM] {service.confirm}</p> : null}
          <p style={{ fontSize: 14, color: "#4C5D6B" }}>Source: {service.source}</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
            <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
            <Link href="/book" className="btn-ghost-gold">Book a Call</Link>
          </div>
        </div>
      </section>
      <section className="svc-block" style={{ background: "#fff" }}>
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">How we work</p>
            <h2>The same shape on every service</h2>
          </div>
          <div className="steps">
            <article className="step"><b>1</b><h3>Scope</h3><p>We confirm the property, the access, and which files you need.</p></article>
            <article className="step"><b>2</b><h3>Shoot</h3><p>We capture only this service. Add-ons are not assumed.</p></article>
            <article className="step"><b>3</b><h3>Delivery</h3><p>Turnaround and file types are [CONFIRM].</p></article>
          </div>
        </div>
      </section>
      <section className="svc-block">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">Questions</p>
            <h2>What we will not guess</h2>
          </div>
          <div className="faq">
            <details open>
              <summary>What does it cost?</summary>
              <p>[CONFIRM] No price for {service.name} was copied from a rate card in this repo.</p>
            </details>
            <details>
              <summary>Do you promise a faster sale?</summary>
              <p>No. Media can show a property. It does not promise more showings or a sale.</p>
            </details>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}

export function ServicesIndex() {
  return (
    <SiteFrame title="Services">
      <div className="crumbs">
        <div className="container">
          <Link href="/">Home</Link> / <span className="here">Services</span>
        </div>
      </div>
      <section className="svc-hero">
        <div className="container">
          <h1>Services</h1>
          <p>Every item in the menu. Uncertain names stay marked [CONFIRM].</p>
        </div>
      </section>
      <section className="svc-block">
        <div className="container include-grid">
          {SALTY_SERVICES.map((item) => (
            <Link key={item.slug} href={`/services/${item.slug}`} className="service-card">
              <h3>{item.name}</h3>
              <p>{item.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </SiteFrame>
  );
}
