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
            <p className="lead">Photography, video, aerial work, or a tour. Ask about pricing on the call. This page does not list a rate.</p>
            <a className="btn-gold" href="#apply">Request a time</a>
          </div>
        </div>
      </section>
      <section className="band band-cream band-pad" id="try">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">Try it yourself</p>
            <h2>See what the listing is missing</h2>
            <p>Write the address down and look at the photos, the video, and the tour that are already online. Bring that to the call.</p>
          </div>
          <div className="prompt-box">
            <p className="prompt-text">Photos, a video, and a tour for [property address]. What is already there?</p>
            <div className="prompt-actions">
              <p className="prompt-note">This is a note for the call. It is not a live scan of a listing.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="band band-navy band-pad" id="how">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">Three steps</p>
            <h2>What happens on the <span className="accent">call</span></h2>
          </div>
          <div className="steps">
            <article className="step"><b>1</b><h3>Tell us the listing</h3><p>Address and which media you want.</p></article>
            <article className="step"><b>2</b><h3>We set the shoot</h3><p>Date, access, and price are agreed on the call.</p></article>
            <article className="step"><b>3</b><h3>We shoot</h3><p>You get the files we agreed on. The delivery date is set then.</p></article>
          </div>
        </div>
      </section>
      <section className="band band-cream band-full band-pad" id="includes">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">Includes</p>
            <h2>What a shoot can <span className="accent">include</span></h2>
          </div>
          <ul className="deliverables">
            <li><i>✓</i><span>Listing photography</span></li>
            <li><i>✓</i><span>Property video and a shorter social cut</span></li>
            <li><i>✓</i><span>Aerial stills and a flyover, when a flight is part of the booking</span></li>
            <li><i>✓</i><span>A walkthrough tour</span></li>
          </ul>
          <p className="price-note">Ask about pricing on the call. This page does not list a package price.</p>
        </div>
      </section>
      <section className="band band-cloud band-pad" id="proof">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">Limits</p>
            <h2>What we will and <span className="accent">will not</span> promise</h2>
          </div>
          <div className="proof-grid">
            <article className="promise-box">
              <h3>We will</h3>
              <ul>
                <li>Shoot the media you asked for.</li>
                <li>Set the date and the price on the call.</li>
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
        </div>
      </section>
      <section className="band band-cream band-pad" id="faq">
        <div className="container">
          <div className="sec-head"><h2>Questions, <span className="accent">answered</span></h2></div>
          <div className="faq">
            <details open>
              <summary>What is the package price?</summary>
              <p>Ask about pricing on the call. This page does not list a rate.</p>
            </details>
            <details>
              <summary>Where do you shoot?</summary>
              <p>The public site is based in Maui. Other areas are discussed on the call.</p>
            </details>
            <details>
              <summary>How long until the files arrive?</summary>
              <p>The delivery date is set when the shoot is booked.</p>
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
          <p>This demo did not email you, text you, or open a live booking calendar. A person still has to confirm the date and the price. Ask about pricing on the call.</p>
          <p><Link href="/" className="btn-gold">Back home</Link></p>
        </div>
      </section>
    </SiteFrame>
  );
}
