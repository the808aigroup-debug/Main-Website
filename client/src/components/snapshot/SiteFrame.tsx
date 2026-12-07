import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useBrand } from "@/brand/BrandProvider";

function SaltMark() {
  return (
    <svg className="stm-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 3 43 14.2v19.6L24 45 5 33.8V14.2Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M24 12.2 35.2 18.8v13.2L24 38.6 12.8 32V18.8Z" fill="#FFD400" />
      <path d="M24 18.5 29.2 21.6v6.2L24 30.9 18.8 27.8v-6.2Z" fill="#F5F3EE" />
    </svg>
  );
}

export default function SiteFrame({
  children,
  title,
}: {
  children: ReactNode;
  title?: string;
}) {
  const brand = useBrand();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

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
      { threshold: 0.14 },
    );
    nodes.forEach((node) => seen.observe(node));
    return () => seen.disconnect();
  }, [location]);

  return (
    <div className="stm">
      <a className="stm-skip" href="#content">
        Skip to content
      </a>
      <header className="stm-header">
        <div className="stm-tape" aria-hidden="true" />
        <div className="stm-bar">
          <Link href="/" className="stm-brand" aria-label={brand.name}>
            <SaltMark />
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
            {brand.offers.map((offer) => (
              <Link
                key={offer.slug}
                href={`/offers/${offer.slug}`}
                aria-current={location === `/offers/${offer.slug}` ? "page" : undefined}
              >
                {offer.nav}
              </Link>
            ))}
            <button type="button" className="stm-cta stm-cta-yellow" data-ai-visibility-open>
              See your AI Visibility Report
            </button>
          </nav>
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="stm-footer">
        <div className="stm-wrap stm-footer-grid">
          <div>
            <h2>{brand.name}</h2>
            <p>{brand.tagline}</p>
          </div>
          <div>
            <p className="stm-kicker" style={{ color: "var(--brand-salt)" }}>
              <i />
              Trades
            </p>
            <ul>
              {brand.offers.map((offer) => (
                <li key={offer.slug}>
                  <Link href={`/offers/${offer.slug}`}>{offer.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="stm-kicker" style={{ color: "var(--brand-salt)" }}>
              <i />
              Desk
            </p>
            <p>
              {brand.email}
              <br />
              <span className="stm-placeholder">Placeholder inbox. Not a live address.</span>
            </p>
            <p>
              {brand.phone ? brand.phone : "No phone line on this demo."}
              {brand.phone ? (
                <>
                  <br />
                  <span className="stm-placeholder">Placeholder number.</span>
                </>
              ) : null}
            </p>
            {brand.bookingUrl ? (
              <p>
                <a href={brand.bookingUrl}>Book a call</a>
              </p>
            ) : (
              <p>Booking calendar is not connected on this demo.</p>
            )}
          </div>
        </div>
        <div className="stm-wrap">
          <p className="stm-fine">
            {brand.footerNote}
            {brand.demo ? " Visibility checks run in sample mode until a Places key is set." : ""}
          </p>
        </div>
        <div className="stm-tape" aria-hidden="true" />
      </footer>
    </div>
  );
}
