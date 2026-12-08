import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";

/** Hidden until we have a real answer. Listed in the PR. */
const SHOW_AREA = false;
const SHOW_TURNAROUND = false;
const SHOW_BIO = false;
const SHOW_PORTFOLIO = true;

const PORTFOLIO = [
  "/portfolio/shot-1.jpg",
  "/portfolio/shot-2.jpg",
  "/portfolio/shot-3.jpg",
  "/portfolio/shot-4.jpg",
  "/portfolio/shot-5.jpg",
  "/portfolio/shot-6.jpg",
  "/portfolio/shot-7.jpg",
  "/portfolio/shot-8.jpg",
];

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
            <h1>Book the shoot for your next <span className="accent">listing</span></h1>
            <p className="lead">Maui listing photos, video, aerial and walkthrough tours. Tell us the address, and we'll set the date and the price on a quick call.</p>
            <div className="hero-actions">
              <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
              <a className="btn-ghost-gold" href="#apply">Book the Shoot</a>
            </div>
          </div>
        </div>
      </section>
      <section className="band band-cream band-pad" id="try">
        <div className="container">
          <div className="sec-head">
            <p className="eyebrow">Try it yourself</p>
            <h2>See what the listing is missing</h2>
            <p>Pull up your listing and look at it like a buyer would. Photos? Video? Aerial? Tour? Note what's missing and bring it to the call.</p>
          </div>
          <div className="prompt-box">
            <p className="prompt-text">[Property address]: Photos ☐ Video ☐ Aerial ☐ Tour ☐</p>
            <div className="prompt-actions">
              <p className="prompt-note">Just a checklist for your call. Nothing gets scanned.</p>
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
            <article className="step"><b>3</b><h3>We shoot</h3><p>You get the files we agreed on.</p></article>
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
          <p className="price-note">Pricing depends on the property and the media you want. We'll quote it on the call.</p>
        </div>
      </section>
      {SHOW_PORTFOLIO ? (
        <section className="band band-cream band-pad" id="portfolio">
          <div className="container">
            <div className="sec-head">
              <p className="eyebrow">The work</p>
              <h2>From the <span className="accent">listings</span></h2>
            </div>
            <div className="gallery">
              {PORTFOLIO.map((src) => (
                <img key={src} src={src} alt="Listing photo from Salty Trades Media" />
              ))}
              <div className="gallery-video">
                <iframe
                  src="https://www.youtube.com/embed/wczkOoq66S8"
                  title="Salty Trades Media property video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </section>
      ) : null}
      {SHOW_BIO ? (
        <section className="band band-cloud band-pad" id="bio">
          <div className="container sec-head">
            <p className="eyebrow">Who's behind the camera</p>
            <h2>The person on the shoot</h2>
          </div>
        </section>
      ) : null}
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
                <li>Promise results we can't control.</li>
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
              <p>Pricing depends on the property and the media you want. We'll quote it on the call.</p>
            </details>
            {SHOW_AREA ? (
              <details>
                <summary>Where do you shoot?</summary>
                <p />
              </details>
            ) : null}
            {SHOW_TURNAROUND ? (
              <details>
                <summary>How long until the files arrive?</summary>
                <p />
              </details>
            ) : null}
          </div>
        </div>
      </section>
      <section className="band band-navy band-pad" id="apply">
        <div className="container apply-shell">
          <div className="apply-copy">
            <span className="demo-ribbon">Demo</span>
            <h2>Request a shoot</h2>
            <p>Tell us the property and what you need. We'll get back to you to set a time.</p>
          </div>
          <form className="form-card" id="leadForm" onSubmit={onSubmit}>
            <label className="field"><span>Name</span><input name="name" required /></label>
            <label className="field"><span>Email</span><input name="email" type="email" required /></label>
            <label className="field"><span>Phone</span><input name="phone" type="tel" required /></label>
            <label className="field"><span>Property or business</span><input name="business" required /></label>
            <label className="field span2"><span>What should we shoot?</span><textarea name="notes" rows={3} /></label>
            <label className="consent span2"><input type="checkbox" name="sms" /><span>I agree to receive text messages from Salty Trades Media at the mobile number above, including updates about my request, appointment reminders, and occasional offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out at any time or HELP for help. Consent is not a condition of any purchase. Checking this box does not send a text from this website.</span></label>
            <div className="stm-hp" aria-hidden="true"><input name="company" tabIndex={-1} autoComplete="off" /></div>
            {error ? <p className="err span2">{error}</p> : null}
            <button className="btn-gold btn-block span2" id="send" type="submit">Book the Shoot</button>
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
          <span className="demo-ribbon">Demo</span>
          <h2>Request received</h2>
          <p>We'll get back to you to set a time. If you need us sooner, call <a href="tel:+18086330482">(808) 633-0482</a>.</p>
          <p><Link href="/" className="btn-gold">Back home</Link></p>
        </div>
      </section>
    </SiteFrame>
  );
}
