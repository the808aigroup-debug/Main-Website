import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { MOTION_COLUMN, PHOTO_COLUMN } from "@/salty/catalog";

const PHONE_DISPLAY = "(808) 633-0482";
const PHONE_HREF = "tel:+18086330482";

function MegaList({ items }: { items: typeof PHOTO_COLUMN }) {
  return (
    <>
      {items.map((item) => (
        <Link key={item.slug} href={`/services/${item.slug}`} className="mega-item">
          <span className="mega-ico" aria-hidden="true">{item.icon}</span>
          <span>
            <strong>
              {item.name}
              {item.badge ? <span className="badge">{item.badge}</span> : null}
            </strong>
            <span>{item.summary}</span>
          </span>
        </Link>
      ))}
    </>
  );
}

export default function SiteFrame({ children, title }: { children: ReactNode; title?: string }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-site", "salty");
    return () => document.documentElement.removeAttribute("data-site");
  }, []);

  useEffect(() => {
    setOpen(false);
    setServicesOpen(false);
    document.title = title ? `${title} · Salty Trades Media` : "Salty Trades Media";
  }, [location, title]);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="salty">
      <a className="stm-skip" href="#content" style={{ position: "absolute", left: 12, top: -40 }}>Skip to content</a>
      <header className={solid || open ? "site-header scrolled" : "site-header"} id="siteHeader">
        <div className="container nav-inner" id="navInner">
          <Link href="/" className="logo-group" aria-label="Salty Trades Media">
            <span className="logo-box">ST</span>
            <span className="logo-text">
              <strong>Salty Trades</strong>
              <small>Media</small>
            </span>
          </Link>
          <button type="button" className="nav-toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span /><span /><span />
          </button>
          <nav className="nav-links" id="navLinks" aria-label="Primary">
            <div className={servicesOpen ? "nav-item open" : "nav-item"} onMouseEnter={() => setServicesOpen(true)} onMouseLeave={() => setServicesOpen(false)}>
              <button type="button" className="nav-link" aria-expanded={servicesOpen} onClick={() => setServicesOpen((v) => !v)}>
                Services <span className="nav-chevron">▾</span>
              </button>
              <div className="mega mega-board">
                <div className="mega-top">
                  <div>
                    <p className="mega-eye">Salty Trades Media services</p>
                    <h3>Eight ways we show a property</h3>
                  </div>
                  <Link href="/services" className="btn-ghost-gold">View all →</Link>
                </div>
                <div className="mega-cols">
                  <div className="mega-col">
                    <h4>Photography</h4>
                    <MegaList items={PHOTO_COLUMN} />
                  </div>
                  <div className="mega-col">
                    <h4>Video and tours</h4>
                    <MegaList items={MOTION_COLUMN} />
                  </div>
                </div>
                <div className="mega-foot">
                  <p>Call <a href={PHONE_HREF}>{PHONE_DISPLAY}</a></p>
                  <div className="mega-actions">
                    <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
                    <Link href="/book" className="btn-ghost-gold">Book the Shoot</Link>
                  </div>
                </div>
              </div>
            </div>
            <a className="nav-link" href="/#process">Process</a>
            <a className="nav-link" href="/listing-media/sample">Check</a>
            <a className="nav-link" href="/#contact">Contact</a>
          </nav>
          <div className="nav-buttons" id="navButtons">
            <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
            <Link href="/book" className="btn-ghost-gold">Book the Shoot</Link>
          </div>
        </div>
      </header>
      <div className={open ? "mobile-panel open" : "mobile-panel"}>
        <a className="nav-link" href="/services">Services</a>
        {PHOTO_COLUMN.concat(MOTION_COLUMN).map((item) => (
          <Link key={item.slug} className="nav-link" href={`/services/${item.slug}`}>{item.name}</Link>
        ))}
        <a className="nav-link" href="/#process">Process</a>
        <a className="nav-link" href={PHONE_HREF}>{PHONE_DISPLAY}</a>
        <div className="nav-buttons">
          <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
          <Link href="/book" className="btn-ghost-gold">Book the Shoot</Link>
        </div>
      </div>
      <main id="content">{children}</main>
      <footer className="site-footer" id="contact">
        <div className="container">
          <div>
            <strong style={{ color: "#fff", fontFamily: "Anton, Impact, sans-serif", letterSpacing: ".04em" }}>SALTY TRADES MEDIA</strong>
            <p>Maui listing photography, property video, and architectural imagery. Phone {PHONE_DISPLAY}. Inbox SaltyTradesMedia@gmail.com.</p>
          </div>
          <div>
            <Link href="/services">All services</Link><br />
            <Link href="/book">Book the Shoot</Link><br />
            <Link href="/listing-media/sample">Sample media check</Link>
          </div>
        </div>
      </footer>
      <button type="button" className="talk" disabled aria-disabled="true" title="Demo only. This assistant does not quote a price or a delivery date. Call (808) 633-0482.">
        <i aria-hidden="true">🎙</i>
        Talk to AI
      </button>
    </div>
  );
}
