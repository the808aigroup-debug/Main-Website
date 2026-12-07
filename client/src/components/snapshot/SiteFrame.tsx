import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useBrand } from "@/brand/BrandProvider";

function phoneHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11) return `tel:+${digits}`;
  return phone ? `tel:${digits}` : "";
}

export default function SiteFrame({ children, title }: { children: ReactNode; title?: string }) {
  const brand = useBrand();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const call = phoneHref(brand.phone);

  useEffect(() => {
    setOpen(false);
    document.title = title ? `${title} · ${brand.name}` : `${brand.name} — ${brand.tagline}`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", brand.heroBody);
  }, [brand, location, title]);

  useLayoutEffect(() => {
    const root = document.querySelector(".stm");
    if (!root) return;
    root.classList.add("stm-js");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = root.querySelectorAll(".stm-rise");
    if (reduce) {
      nodes.forEach((node) => node.classList.add("is-in"));
      return;
    }
    const seen = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-in");
        });
      },
      { threshold: 0.16 },
    );
    nodes.forEach((node) => seen.observe(node));
    return () => seen.disconnect();
  }, [location]);

  return (
    <div className="stm">
      <a className="stm-skip" href="#content">Skip to content</a>
      <header className="stm-header">
        <div className="stm-bar">
          <Link href="/" className="stm-brand" aria-label={brand.name}>
            <span className="stm-mark">ST</span>
            <span className="stm-word">
              <strong>{brand.wordmark}</strong>
              <em>{brand.wordmarkSub}</em>
            </span>
          </Link>
          <button
            type="button"
            className="stm-nav-toggle"
            aria-expanded={open}
            aria-controls="stm-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
          <nav id="stm-nav" className={open ? "stm-nav is-open" : "stm-nav"} aria-label="Primary">
            <details className="stm-drop">
              <summary>Services</summary>
              <div className="stm-drop-panel">
                {brand.offers.map((offer) => (
                  <Link key={offer.slug} href={`/offers/${offer.slug}`}>{offer.name}</Link>
                ))}
              </div>
            </details>
            <a href="/#process">Process</a>
            <button type="button" className="stm-cta stm-cta-fill" data-ai-visibility-open>
              See your AI Visibility Report
            </button>
            <button type="button" className="stm-cta stm-cta-soft" data-ai-visibility-open>
              Claim your ChatGPT profile
            </button>
            {call ? <a className="stm-cta stm-cta-line" href={call}>Call</a> : null}
          </nav>
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="stm-footer">
        <div className="stm-wrap stm-footer-grid">
          <div>
            <h2>{brand.name}</h2>
            <p>{brand.tagline}</p>
            {call ? <p><a href={call}>{brand.phone}</a></p> : null}
          </div>
          <div>
            <p className="stm-kicker"><i />Trades</p>
            <ul>
              {brand.offers.map((offer) => (
                <li key={offer.slug}><Link href={`/offers/${offer.slug}`}>{offer.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="stm-kicker"><i />Desk</p>
            <p>
              {brand.email}
              <br />
              <span>Placeholder inbox. Not a live address.</span>
            </p>
            <p>{brand.bookingUrl ? <a href={brand.bookingUrl}>Book a call</a> : "Booking calendar is not connected on this demo."}</p>
          </div>
        </div>
        <div className="stm-wrap">
          <p className="stm-fine">
            {brand.footerNote}
            {brand.demo ? " Visibility checks run in sample mode until a Places key is set." : ""}
          </p>
        </div>
      </footer>
    </div>
  );
}
