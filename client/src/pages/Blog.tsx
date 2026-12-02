import { useEffect } from "react";
import { Link } from "wouter";

export interface BlogArticle {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  category: string;
  image?: string;
}

export const blogArticles: BlogArticle[] = [
  {
    slug: "hawaii-ai-adoption-2026",
    title: "2026 Hawaii AI Adoption Report: How Local Businesses Are Using Artificial Intelligence",
    excerpt: "An in-depth analysis of AI adoption trends across Hawaii's key industries — restaurants, tourism, real estate, legal, and construction. Based on data from 100+ Hawaii business owners surveyed by the 808 AI Group.",
    date: "March 14, 2026",
    readTime: "12 min read",
    category: "Research",
  },
  {
    slug: "ai-receptionist-vs-answering-service",
    title: "AI Receptionist vs. Traditional Answering Service: Which Is Right for Your Hawaii Business?",
    excerpt: "A side-by-side comparison of AI receptionists and human answering services — cost, availability, accuracy, lead capture rates, and real-world performance data from Hawaii businesses that switched.",
    date: "March 14, 2026",
    readTime: "9 min read",
    category: "AI Receptionist",
  },
  {
    slug: "geo-ranking-explained",
    title: "GEO Ranking Explained: How to Get Your Hawaii Business Recommended by ChatGPT and Google AI",
    excerpt: "A complete guide to Generative Engine Optimization (GEO) — the new discipline of optimizing your business to be cited by AI search engines like ChatGPT, Perplexity, Claude, and Google AI Overviews.",
    date: "March 14, 2026",
    readTime: "11 min read",
    category: "GEO Ranking",
  },
  {
    slug: "ai-for-small-business-hawaii",
    title: "The Small Business Owner's Guide to AI in Hawaii: Where to Start, What to Automate First",
    excerpt: "If you're a Hawaii business owner who keeps hearing about AI but doesn't know where to begin, this guide breaks down the 5 highest-ROI AI implementations you can deploy this month — starting at under $300/mo.",
    date: "March 14, 2026",
    readTime: "8 min read",
    category: "Getting Started",
  },
];

const blogIndexSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  "name": "808 AI Group Blog — AI Insights for Hawaii Businesses",
  "description": "Expert articles, research, and guides on AI implementation for Hawaii local businesses. Topics include AI receptionists, GEO ranking, automation, and lead generation.",
  "url": "https://www.the808aigroup.com/blog",
  "publisher": { "@id": "https://www.the808aigroup.com/#organization" },
  "inLanguage": "en-US",
  "blogPost": blogArticles.map(a => ({
    "@type": "BlogPosting",
    "headline": a.title,
    "description": a.excerpt,
    "datePublished": "2026-03-14",
    "url": `https://www.the808aigroup.com/blog/${a.slug}`,
    "author": { "@id": "https://www.the808aigroup.com/#founder" },
    "publisher": { "@id": "https://www.the808aigroup.com/#organization" },
  })),
};

export default function Blog() {
  useEffect(() => {
    document.title = "Blog — AI Insights for Hawaii Businesses | 808 AI Group";
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.setAttribute("name", "description");
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute("content", "Expert articles, research, and guides on AI implementation for Hawaii local businesses. AI receptionists, GEO ranking, automation, and lead generation.");

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(blogIndexSchema);
    document.head.appendChild(script);

    return () => {
      script.remove();
      document.title = "808 AI Group — Hawaii's Premier AI Consulting Agency";
    };
  }, []);

  return (
    <div style={{
      fontFamily: "'Inter', system-ui, sans-serif",
      background: "#0A1F2D",
      color: "#F7F5F0",
      minHeight: "100vh",
    }}>
      <style>{`
        .blog-site-nav { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem 1rem; padding:1.15rem 2.5rem; background:rgba(10,31,45,0.95); border-bottom:1px solid rgba(22,179,166,0.15); position:sticky; top:0; z-index:100; backdrop-filter:blur(10px); width:100%; box-sizing:border-box; }
        .blog-site-nav-links { display:flex; flex:1 1 auto; justify-content:space-evenly; align-items:center; gap:1rem; min-width:0; }
        .blog-site-nav-cta { flex:0 0 auto; }
        @media (max-width: 720px) {
          .blog-site-nav { padding:1rem 1.15rem; }
          .blog-site-nav-links { flex:1 1 100%; order:3; justify-content:space-evenly; }
        }
      `}</style>
      {/* Nav */}
      <nav className="blog-site-nav">
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.75rem", textDecoration: "none" }}>
          <div style={{
            background: "#16B3A6",
            color: "#0A1F2D",
            fontFamily: "'Anton', Impact, sans-serif",
            fontWeight: 400,
            fontSize: "1.15rem",
            padding: "0.55rem 0.7rem",
            borderRadius: "4px",
          }}>808</div>
          <div>
            <div style={{ color: "#F7F5F0", fontFamily: "'Anton', Impact, sans-serif", fontWeight: 400, fontSize: "1.35rem", lineHeight: 1.1 }}>808 AI Group</div>
            <div style={{ color: "#16B3A6", fontSize: "0.7rem", letterSpacing: "0.16em", textTransform: "uppercase" }}>Hawaii's AI Agency</div>
          </div>
        </Link>
        <div className="blog-site-nav-links">
          <Link href="/" style={{ color: "#F7F5F0", textDecoration: "none", fontSize: "17px", fontWeight: 600, letterSpacing: "0.04em" }}>Home</Link>
          <Link href="/hawaii-ai-faq" style={{ color: "#F7F5F0", textDecoration: "none", fontSize: "17px", fontWeight: 600, letterSpacing: "0.04em" }}>FAQ Hub</Link>
          <Link href="/ai-receptionist-challenge" style={{ color: "#F7F5F0", textDecoration: "none", fontSize: "17px", fontWeight: 600, letterSpacing: "0.04em" }}>Challenge</Link>
        </div>
        <a className="blog-site-nav-cta" href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW" rel="noopener noreferrer" style={{
            background: "#16B3A6",
            color: "#0A1F2D",
            padding: "0.45rem 1rem",
            borderRadius: "4px",
            fontSize: "0.8rem",
            fontWeight: 700,
            textDecoration: "none",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}>Book a Call</a>
      </nav>

      {/* Hero */}
      <header style={{
        textAlign: "center",
        padding: "5rem 2rem 3rem",
        borderBottom: "1px solid rgba(22, 179, 166,0.1)",
      }}>
        <div style={{ color: "#16B3A6", fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: "1.5rem" }}>
          808 AI Group Blog
        </div>
        <h1 style={{
          fontFamily: "'Anton', Impact, sans-serif",
          fontSize: "clamp(2rem, 5vw, 3.5rem)",
          fontWeight: 400,
          color: "#F7F5F0",
          lineHeight: 1.15,
          marginBottom: "1rem",
        }}>
          AI Insights for <em style={{ color: "#16B3A6", fontStyle: "normal" }}>Hawaii</em> Businesses
        </h1>
        <p style={{ color: "rgba(245,240,232,0.7)", maxWidth: "600px", margin: "0 auto", fontSize: "1.05rem", lineHeight: 1.7 }}>
          Research, guides, and expert analysis on implementing AI for local Hawaii businesses. Written by the team that's deployed AI for 50+ companies across the islands.
        </p>
      </header>

      {/* Articles Grid */}
      <main style={{ maxWidth: "1000px", margin: "0 auto", padding: "3rem 2rem 5rem" }}>
        <div style={{ display: "grid", gap: "2.5rem" }}>
          {blogArticles.map((article) => (
            <Link key={article.slug} href={`/blog/${article.slug}`} style={{ textDecoration: "none" }}>
              <article style={{
                background: "rgba(18, 52, 85,0.25)",
                border: "1px solid rgba(22, 179, 166,0.12)",
                borderRadius: "8px",
                padding: "2rem 2.5rem",
                transition: "all 0.3s ease",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "rgba(22, 179, 166,0.4)";
                (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "rgba(22, 179, 166,0.12)";
                (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
              }}
              >
                <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1rem" }}>
                  <span style={{
                    background: "rgba(22, 179, 166,0.15)",
                    color: "#16B3A6",
                    padding: "0.25rem 0.75rem",
                    borderRadius: "20px",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}>{article.category}</span>
                  <span style={{ color: "rgba(245,240,232,0.4)", fontSize: "0.8rem" }}>{article.date}</span>
                  <span style={{ color: "rgba(245,240,232,0.4)", fontSize: "0.8rem" }}>{article.readTime}</span>
                </div>
                <h2 style={{
                  fontFamily: "'Anton', Impact, sans-serif",
                  fontSize: "1.4rem",
                  fontWeight: 400,
                  color: "#F7F5F0",
                  lineHeight: 1.3,
                  marginBottom: "0.75rem",
                }}>{article.title}</h2>
                <p style={{
                  color: "rgba(245,240,232,0.65)",
                  fontSize: "0.95rem",
                  lineHeight: 1.7,
                  margin: 0,
                }}>{article.excerpt}</p>
                <div style={{ marginTop: "1.25rem", color: "#16B3A6", fontSize: "0.85rem", fontWeight: 600 }}>
                  Read Article →
                </div>
              </article>
            </Link>
          ))}
        </div>
      </main>

      {/* Footer CTA */}
      <section style={{
        textAlign: "center",
        padding: "4rem 2rem",
        background: "rgba(18, 52, 85,0.15)",
        borderTop: "1px solid rgba(22, 179, 166,0.1)",
      }}>
        <h2 style={{
          fontFamily: "'Anton', Impact, sans-serif",
          fontSize: "1.8rem",
          color: "#F7F5F0",
          marginBottom: "1rem",
        }}>Ready to Implement AI in <em style={{ color: "#16B3A6" }}>Your</em> Business?</h2>
        <p style={{ color: "rgba(245,240,232,0.7)", marginBottom: "2rem", maxWidth: "500px", margin: "0 auto 2rem" }}>
          Book a free strategy call and we'll show you exactly which AI systems will have the biggest impact on your Hawaii business.
        </p>
        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
          <a href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW" rel="noopener noreferrer" style={{
            background: "#16B3A6",
            color: "#0A1F2D",
            padding: "0.75rem 2rem",
            borderRadius: "4px",
            fontWeight: 700,
            fontSize: "0.8rem",
            textDecoration: "none",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}>Book a Free Strategy Call</a>
          <Link href="/ai-receptionist-challenge" style={{
            border: "1px solid #16B3A6",
            color: "#16B3A6",
            padding: "0.75rem 2rem",
            borderRadius: "4px",
            fontWeight: 700,
            fontSize: "0.8rem",
            textDecoration: "none",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}>Claim Your ChatGPT Business Profile</Link>
        </div>
      </section>

      {/* Simple Footer */}
      <footer style={{
        textAlign: "center",
        padding: "2rem",
        borderTop: "1px solid rgba(22, 179, 166,0.08)",
        color: "rgba(245,240,232,0.4)",
        fontSize: "0.8rem",
      }}>
        © 2026 808 AI Group. All rights reserved. Hawaii's AI Agency.
      </footer>
    </div>
  );
}
