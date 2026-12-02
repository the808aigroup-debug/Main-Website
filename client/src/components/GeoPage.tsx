import { useEffect, useRef } from "react";
import type { GeoPageData } from "@/geo-pages";

interface GeoPageProps {
  page: GeoPageData;
}

/**
 * GeoPage renders a full GEO-optimized service page within the React app.
 * It injects scoped CSS, sets the document title/meta, and adds JSON-LD schemas.
 */
export default function GeoPage({ page }: GeoPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Set document title
    document.title = page.title;

    // Set meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.setAttribute("name", "description");
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute("content", page.metaDescription);

    // Inject JSON-LD schemas
    const jsonLdElements: HTMLScriptElement[] = [];
    for (const schema of page.jsonLd) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
      jsonLdElements.push(script);
    }

    // Cleanup on unmount
    return () => {
      // Remove JSON-LD scripts
      for (const el of jsonLdElements) {
        el.remove();
      }
      // Reset title
      document.title = "808 AI Group — Hawaii's Premier AI Consulting Agency";
    };
  }, [page]);

  // After rendering the HTML, initialize the mobile nav toggle
  useEffect(() => {
    if (!containerRef.current) return;

    const navToggle = containerRef.current.querySelector("#navToggle") as HTMLElement;
    const navLinks = containerRef.current.querySelector("#navLinks") as HTMLElement;

    if (navToggle && navLinks) {
      const handler = () => navLinks.classList.toggle("active");
      navToggle.addEventListener("click", handler);
      return () => navToggle.removeEventListener("click", handler);
    }
  }, [page]);

  // Swap the AI Receptionist placeholder when data-ai-receptionist-video-url is set.
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const frame = root.querySelector("[data-ai-receptionist-video-url]") as HTMLElement | null;
    if (!frame || frame.querySelector("video")) return;
    const url = (frame.getAttribute("data-ai-receptionist-video-url") || "").trim();
    if (!url) return;
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = url;
    frame.classList.add("is-ready");
    frame.insertBefore(video, frame.firstChild);
  }, [page]);


  // Load Talk to Mikey on the AI Receptionist page (inline scripts in bodyHtml do not run in React).
  useEffect(() => {
    if (!containerRef.current) return;
    if (!containerRef.current.querySelector("#mikey-hero")) return;
    if (document.querySelector('script[data-talk-to-mikey]')) return;
    const s = document.createElement("script");
    s.src = "/talk-to-mikey.js";
    s.defer = true;
    s.setAttribute("data-talk-to-mikey", "1");
    document.body.appendChild(s);
  }, [page]);

  // Handle FAQ accordion if present
  useEffect(() => {
    if (!containerRef.current) return;

    const faqItems = containerRef.current.querySelectorAll(".faq-item");
    if (faqItems.length === 0) return;

    const handlers: Array<{ el: HTMLElement; handler: () => void }> = [];

    faqItems.forEach((item) => {
      const question = item.querySelector("h2") as HTMLElement;
      if (question) {
        const handler = () => {
          item.classList.toggle("active");
        };
        question.addEventListener("click", handler);
        handlers.push({ el: question, handler });
      }
    });

    return () => {
      handlers.forEach(({ el, handler }) => {
        el.removeEventListener("click", handler);
      });
    };
  }, [page]);

  // Handle scroll-based category nav highlighting for FAQ page
  useEffect(() => {
    if (!containerRef.current) return;
    if (page.slug !== "hawaii-ai-faq") return;

    const categoryLinks = containerRef.current.querySelectorAll(".category-link");
    const categories = containerRef.current.querySelectorAll(".faq-category");

    if (categoryLinks.length === 0 || categories.length === 0) return;

    // Click handlers for category links
    const clickHandlers: Array<{ el: HTMLElement; handler: (e: Event) => void }> = [];
    categoryLinks.forEach((link) => {
      const handler = (e: Event) => {
        e.preventDefault();
        const href = (link as HTMLAnchorElement).getAttribute("href");
        if (href) {
          const target = containerRef.current?.querySelector(href);
          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      };
      (link as HTMLElement).addEventListener("click", handler);
      clickHandlers.push({ el: link as HTMLElement, handler });
    });

    // Scroll-based highlighting
    const scrollHandler = () => {
      let current = "";
      categories.forEach((cat) => {
        const rect = cat.getBoundingClientRect();
        if (rect.top <= 200) {
          current = cat.id;
        }
      });
      categoryLinks.forEach((link) => {
        link.classList.remove("active");
        if ((link as HTMLAnchorElement).getAttribute("href") === `#${current}`) {
          link.classList.add("active");
        }
      });
    };

    window.addEventListener("scroll", scrollHandler);

    return () => {
      window.removeEventListener("scroll", scrollHandler);
      clickHandlers.forEach(({ el, handler }) => {
        el.removeEventListener("click", handler);
      });
    };
  }, [page]);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: page.css }} />
      <div
        ref={containerRef}
        className="geo-page-container"
        dangerouslySetInnerHTML={{ __html: page.bodyHtml }}
      />
    </>
  );
}
