import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";
import { useBrand } from "@/brand/BrandProvider";

const steps = [
  { index: "01", title: "A conversation", body: "We talk through the business and which of the three trades should come first." },
  { index: "02", title: "A written plan", body: "You get the order of work in plain language, before anything is built." },
  { index: "03", title: "The build", body: "The site, the voice, or the profile work, scoped to what we agreed." },
  { index: "04", title: "The check", body: "The free report stays available: the public Google listing, or one dated ChatGPT reply." },
];

export default function SnapshotHome() {
  const brand = useBrand();
  const [variant, setVariant] = useState<"A" | "B">("A");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const payload = {
      variant,
      firstName: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      businessName: String(data.get("business") || "").trim(),
      island: String(data.get("area") || "").trim(),
      smsConsent: data.get("sms") === "on",
      companyWebsite: String(data.get("company") || ""),
    };
    if (payload.companyWebsite) return;
    setPending(true);
    setStatus("Building your report…");
    try {
      const response = await fetch("/api/ai-visibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.ok) {
        setPending(false);
        setStatus(json.error || "Something went wrong. Please try again.");
        return;
      }
      if (json.reportUrl) window.location.href = json.reportUrl;
    } catch {
      setPending(false);
      setStatus("Something went wrong. Please try again.");
    }
  }

  return (
    <SiteFrame>
      <section className="stm-hero">
        <div className="stm-hero-scrim" />
        <div className="stm-hero-in">
          <p className="eyebrow">{brand.heroKicker}</p>
          <h1>{brand.heroHeadline}</h1>
          <p>{brand.heroBody}</p>
          <div className="stm-hero-actions">
            <button type="button" className="btn-gold" data-ai-visibility-open>See your AI Visibility Report</button>
            <button type="button" className="btn-gold" data-ai-visibility-open>Claim your ChatGPT profile</button>
            <a className="btn-ghost-white" href="#services">The three trades</a>
          </div>
          <div className="stm-stats">
            {brand.offers.map((offer) => (
              <Link key={offer.slug} href={`/offers/${offer.slug}`}>
                <strong>{offer.index}</strong>
                <span>{offer.nav}</span>
              </Link>
            ))}
          </div>
          <p className="stm-scroll">Scroll</p>
        </div>
      </section>

      <section className="stm-band stm-mission">
        <div className="stm-wrap">
          <p className="eyebrow">Our approach</p>
          <span className="gold-rule" />
          <h2>Three trades. Nothing extra.</h2>
          <p>
            We build a custom website, an AI voice receptionist, and a ChatGPT business profile you can claim. The free check shows the public Google listing next to one dated reply. It does not promise a ranking.
          </p>
        </div>
      </section>

      <section className="stm-band stm-services" id="services">
        <div className="stm-wrap">
          <p className="eyebrow">What we build</p>
          <span className="gold-rule" />
          <h2 className="section-heading">Three ways the work shows up</h2>
          <p className="lede">The same three offers, in the same kind of card. Nothing else is hiding in the menu.</p>
          <div className="stm-grid">
            {brand.offers.map((offer) => (
              <Link key={offer.slug} href={`/offers/${offer.slug}`} className="service-card">
                <span className="tag">{offer.index}</span>
                <h3>{offer.name}</h3>
                <p>{offer.summary}</p>
                <em>Read the trade</em>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="stm-band stm-quote" aria-label="A line from the shop">
        <p>The grain should show. That is the point of the work.</p>
      </section>

      <section className="stm-band stm-check" id="check">
        <div className="stm-wrap stm-check-grid">
          <div>
            <p className="eyebrow">Free check</p>
            <h2>See Google, or one ChatGPT reply.</h2>
            <p className="copy">Same form either way. We save the page. This site does not email it and does not text it.</p>
            <ol className="stm-days">
              {brand.offers.map((offer) => (
                <li key={offer.slug}>
                  <strong>{offer.index}</strong>
                  <div>
                    <b>{offer.name}</b>
                    <p>{offer.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <form className="stm-form" onSubmit={onSubmit}>
            <h3>Build my report</h3>
            <p>Pick Google or ChatGPT, then tell us who to look up.</p>
            <div className="stm-choice">
              <label><input type="radio" name="variant" checked={variant === "A"} onChange={() => setVariant("A")} /> See how Google sees you</label>
              <label><input type="radio" name="variant" checked={variant === "B"} onChange={() => setVariant("B")} /> See what ChatGPT says about you</label>
            </div>
            <label className="stm-field"><span>Name</span><input name="name" autoComplete="name" required /></label>
            <label className="stm-field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
            <label className="stm-field"><span>Phone</span><input name="phone" type="tel" autoComplete="tel" required /></label>
            <label className="stm-field"><span>Business name</span><input name="business" autoComplete="organization" required /></label>
            <label className="stm-field">
              <span>{brand.areaLabel}</span>
              <select name="area" required defaultValue="">
                <option value="" disabled>Choose</option>
                {brand.areas.map((area) => <option key={area} value={area}>{area}</option>)}
              </select>
            </label>
            <label className="stm-consent">
              <input name="sms" type="checkbox" />
              <span>{brand.consentText} <a href={brand.privacyUrl}>Privacy Policy</a> · <a href={brand.smsTermsUrl}>SMS Terms</a>.</span>
            </label>
            <div className="stm-hp" aria-hidden="true">
              <label>Leave this empty<input name="company" tabIndex={-1} autoComplete="off" /></label>
            </div>
            {status ? <div className="stm-error" role="status">{status}</div> : null}
            <button className="btn-gold" type="submit" disabled={pending}>Build my report</button>
          </form>
        </div>
      </section>

      <section className="stm-band stm-process" id="process">
        <div className="stm-wrap">
          <p className="eyebrow">How it goes</p>
          <span className="gold-rule" />
          <h2>Here is what happens next</h2>
          <div className="stm-steps">
            {steps.map((step) => (
              <article key={step.index} className="stm-step">
                <span>{step.index}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="stm-band stm-close">
        <h2>Ready for a clear look?</h2>
        <p>The check is free. If you would rather talk, the line below is the number for this demo.</p>
        <div className="stm-hero-actions">
          <button type="button" className="btn-gold" data-ai-visibility-open>See your AI Visibility Report</button>
          {brand.phone ? <a className="phone" href={`tel:+1${brand.phone.replace(/\D/g, "")}`}>{brand.phone}</a> : null}
        </div>
      </section>
    </SiteFrame>
  );
}
