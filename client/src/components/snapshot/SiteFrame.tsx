import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useBrand } from "@/brand/BrandProvider";

function phoneHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11) return `tel:+${digits}`;
  return digits ? `tel:${digits}` : "";
}

export default function SiteFrame({ children, title }: { children: ReactNode; title?: string }) {
  const brand = useBrand();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const call = phoneHref(brand.phone);

  useEffect(() => {
    setOpen(false);
    document.title = title ? `${title} · ${brand.name}` : `${brand.name}`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", brand.heroBody);
  }, [brand, location, title]);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="stm">
      <a className="stm-skip" href="#content">Skip to content</a>
      <nav className={solid || open ? "stm-nav is-solid" : "stm-nav"} aria-label="Primary">
        <div className="stm-nav-in">
          <Link href="/" className="stm-logo" aria-label={brand.name}>
            <span className="stm-logo-box">ST</span>
            <span>
              <strong>{brand.wordmark}</strong>
              <small>{brand.wordmarkSub}</small>
            </span>
          </Link>
          <button type="button" className="stm-menu" aria-expanded={open} aria-controls="stm-links" onClick={() => setOpen((v) => !v)}>
            {open ? "Close" : "Menu"}
          </button>
          <div id="stm-links" className={open ? "stm-links is-open" : "stm-links"}>
            <details className="stm-drop">
              <summary>Services</summary>
              <div className="stm-drop-panel">
                {brand.offers.map((offer) => (
                  <Link key={offer.slug} href={`/offers/${offer.slug}`}>{offer.name}</Link>
                ))}
              </div>
            </details>
            <a href="/#process">Process</a>
            <a href="/#check">Check</a>
            <a href="/#contact">Contact</a>
          </div>
          <div className={open ? "stm-nav-ctas is-open" : "stm-nav-ctas"}>
            <button type="button" className="btn-gold" data-ai-visibility-open>See your AI Visibility Report</button>
            <button type="button" className="btn-gold" data-ai-visibility-open>Claim your ChatGPT profile</button>
            {call ? <a className="btn-ghost-white" href={call}>Call</a> : null}
          </div>
        </div>
      </nav>
      <main id="content">{children}</main>
      <footer className="stm-footer" id="contact">
        <div className="stm-wrap stm-footer-grid">
          <div>
            <h2>{brand.name}</h2>
            <p>{brand.tagline}</p>
            {call ? <p><a href={call}>{brand.phone}</a></p> : null}
          </div>
          <div>
            <p className="stm-foot-label">Trades</p>
            <ul>
              {brand.offers.map((offer) => (
                <li key={offer.slug}><Link href={`/offers/${offer.slug}`}>{offer.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="stm-foot-label">Desk</p>
            <p>{brand.email}<br />Placeholder inbox. Not a live address.</p>
            <p>{brand.bookingUrl ? <a href={brand.bookingUrl}>Book a call</a> : "Booking calendar is not connected on this demo."}</p>
          </div>
        </div>
        <div className="stm-wrap"><p className="stm-fine">{brand.footerNote}{brand.demo ? " Visibility checks run in sample mode until a Places key is set." : ""}</p></div>
      </footer>
    </div>
  );
}
