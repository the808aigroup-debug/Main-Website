import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";

export default function BookPage() {
  const [, setLocation] = useLocation();
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (String(data.get("company") || "")) return;
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    if (name.length < 2 || !email.includes("@") || phone.replace(/\D/g, "").length < 10) {
      setError("Add your name, email, and a phone number with at least 10 digits.");
      return;
    }
    setLocation("/thanks");
  }

  return (
    <SiteFrame title="Book a shoot">
      <section className="hero" id="top">
        <div className="hero-bg" />
        <div className="hero-scrim" />
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker">Salty Trades Media</p>
            <h1>Book the <span className="accent">shoot</span></h1>
            <p className="lead">Photography, video, drone, or a tour. The package price is [CONFIRM]. Nothing on this page is a published rate.</p>
            <a className="btn-gold" href="#apply">Request a time</a>
          </div>
        </div>
      </section>
      <section className="band band-cream band-pad" id="try">
        <div className="container sec-head">
          <p className="eyebrow">What you are booking</p>
          <h2>A shoot, not a promise of a sale</h2>
          <p>We show the property. We do not promise days on market, extra showings, or a price.</p>
        </div>
      </section>
      <section className="band band-navy band-pad" id="how">
        <div className="container">
          <div className="sec-head"><h2>Three steps</h2></div>
          <div className="steps">
            <article className="step"><b>1</b><h3>Tell us the listing</h3><p>Address and which media you want.</p></article>
            <article className="step"><b>2</b><h3>We confirm</h3><p>Date, access, and price stay [CONFIRM] until we reply.</p></article>
            <article className="step"><b>3</b><h3>We shoot</h3><p>Files go back to you. Delivery speed is [CONFIRM].</p></article>
          </div>
        </div>
      </section>
      <section className="band band-cream band-pad" id="includes">
        <div className="container">
          <div className="sec-head"><h2>What a shoot can include</h2></div>
          <ul className="deliverables">
            <li><i>✓</i><span>Listing photography</span></li>
            <li><i>✓</i><span>Property video and reels</span></li>
            <li><i>✓</i><span>Aerial drone, where it is allowed [CONFIRM]</span></li>
            <li><i>✓</i><span>A tour. Zillow 360 is [CONFIRM]</span></li>
          </ul>
          <p className="price-note">Package price, including any $799 figure: <strong>[CONFIRM]</strong>. It was not in this repo.</p>
        </div>
      </section>
      <section className="band band-cloud band-pad" id="proof">
        <div className="container proof-grid">
          <article className="promise-box">
            <h3>We will</h3>
            <ul>
              <li>Shoot the media you asked for.</li>
              <li>Say when a detail is still [CONFIRM].</li>
            </ul>
          </article>
          <article className="promise-box">
            <h3>We will not</h3>
            <ul>
              <li>Invent a testimonial or a sale statistic.</li>
              <li>Promise the listing will sell faster.</li>
            </ul>
          </article>
        </div>
      </section>
      <section className="band band-cream band-pad" id="faq">
        <div className="container">
          <div className="sec-head"><h2>Questions</h2></div>
          <div className="faq">
            <details>
              <summary>What is the package price?</summary>
              <p>[CONFIRM] No $799 rate card was in this repo or on the pages we read.</p>
            </details>
            <details>
              <summary>Where do you shoot?</summary>
              <p>The public site says Maui. Coverage outside Maui is [CONFIRM].</p>
            </details>
          </div>
        </div>
      </section>
      <section className="band band-navy band-pad" id="apply">
        <div className="container apply-shell">
          <div className="apply-copy">
            <h2>Request a shoot</h2>
            <p>This form stays on the demo. It does not open a live calendar and it does not charge a card.</p>
          </div>
          <form className="form-card" id="leadForm" onSubmit={onSubmit}>
            <label className="field"><span>Name</span><input name="name" required /></label>
            <label className="field"><span>Email</span><input name="email" type="email" required /></label>
            <label className="field"><span>Phone</span><input name="phone" type="tel" required /></label>
            <label className="field"><span>Property or business</span><input name="business" required /></label>
            <label className="field span2"><span>What should we shoot?</span><textarea name="notes" rows={3} /></label>
            <label className="consent span2"><input type="checkbox" name="sms" /><span>Text updates are optional. Leave this unchecked. Checking it does not send a text from this demo.</span></label>
            <div className="stm-hp" aria-hidden="true"><input name="company" tabIndex={-1} autoComplete="off" /></div>
            {error ? <p className="err span2">{error}</p> : null}
            <button className="btn-gold btn-block span2" id="send" type="submit">Send the request</button>
          </form>
        </div>
      </section>
    </SiteFrame>
  );
}

export function ThanksPage() {
  return (
    <SiteFrame title="Request received">
      <section className="band band-cream band-pad" style={{ paddingTop: 140 }}>
        <div className="container sec-head">
          <p className="eyebrow">Demo</p>
          <h2>Request noted</h2>
          <p>This demo did not email you, text you, or open a live booking calendar. A person still has to confirm the date and the price. Price remains [CONFIRM].</p>
          <p><Link href="/" className="btn-gold">Back home</Link></p>
        </div>
      </section>
    </SiteFrame>
  );
}
