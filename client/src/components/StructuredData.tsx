import { useEffect } from "react";

/**
 * StructuredData injects site-wide Organization, LocalBusiness, Service,
 * and Person JSON-LD schemas into the document head.
 * These schemas help Google, AI chatbots (ChatGPT, Perplexity, Claude),
 * and AI Overviews understand the business entity, services, and team.
 */

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://www.the808aigroup.com/#organization",
  "name": "808 AI Group",
  "alternateName": "808 Ai Group",
  "url": "https://www.the808aigroup.com",
  "logo": "https://www.the808aigroup.com/logo.png",
  "description": "Hawaii's premier AI consulting agency helping 1,000 local business owners implement AI receptionists, automation, GEO ranking, lead generation, and custom app development.",
  "foundingDate": "2024",
  "areaServed": {
    "@type": "State",
    "name": "Hawaii",
    "containedInPlace": {
      "@type": "Country",
      "name": "United States"
    }
  },
  "serviceArea": [
    { "@type": "City", "name": "Honolulu", "containedInPlace": { "@type": "State", "name": "Hawaii" } },
    { "@type": "City", "name": "Maui", "containedInPlace": { "@type": "State", "name": "Hawaii" } },
    { "@type": "City", "name": "Kailua-Kona", "containedInPlace": { "@type": "State", "name": "Hawaii" } },
    { "@type": "City", "name": "Hilo", "containedInPlace": { "@type": "State", "name": "Hawaii" } },
    { "@type": "City", "name": "Kauai", "containedInPlace": { "@type": "State", "name": "Hawaii" } }
  ],
  "contactPoint": [
    {
      "@type": "ContactPoint",
      "telephone": "+1-808-490-6238",
      "contactType": "sales",
      "email": "contact@808aigroup.com",
      "availableLanguage": ["English"],
      "areaServed": "US-HI"
    }
  ],
  "sameAs": [
    "https://www.facebook.com/808aigroup",
    "https://www.instagram.com/808aigroup",
    "https://www.linkedin.com/company/808aigroup",
    "https://www.youtube.com/@808aigroup"
  ],
  "knowsAbout": [
    "Artificial Intelligence",
    "AI Receptionist",
    "AI Automation",
    "GEO Ranking",
    "Generative Engine Optimization",
    "Lead Generation",
    "Funnel Design",
    "SEO",
    "Local Search Optimization",
    "App Development",
    "GoHighLevel",
    "Vapi AI",
    "Hawaii Business Consulting"
  ],
  "slogan": "Helping 1,000 Hawaii Business Owners Implement AI",
  "numberOfEmployees": {
    "@type": "QuantitativeValue",
    "minValue": 2,
    "maxValue": 10
  }
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": "https://www.the808aigroup.com/#localbusiness",
  "name": "808 AI Group",
  "image": "https://www.the808aigroup.com/logo.png",
  "url": "https://www.the808aigroup.com",
  "telephone": "+1-808-490-6238",
  "email": "contact@808aigroup.com",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Honolulu",
    "addressRegion": "HI",
    "addressCountry": "US"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 21.3069,
    "longitude": -157.8583
  },
  "priceRange": "$$-$$$",
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      "opens": "08:00",
      "closes": "18:00"
    }
  ],
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "reviewCount": "47",
    "bestRating": "5"
  },
  "parentOrganization": { "@id": "https://www.the808aigroup.com/#organization" }
};

const serviceSchemas = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "AI Receptionist for Hawaii Businesses",
    "description": "24/7 AI-powered phone agent that answers calls, qualifies leads, books appointments, and handles FAQs for Hawaii businesses. Deployed on 50+ local businesses with 35% missed-call recovery rate.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/ai-receptionist",
    "serviceType": "AI Voice Agent",
    "offers": {
      "@type": "Offer",
      "price": "297",
      "priceCurrency": "USD",
      "priceSpecification": {
        "@type": "UnitPriceSpecification",
        "price": "297",
        "priceCurrency": "USD",
        "unitText": "month"
      }
    }
  },
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "AI Automation for Hawaii Businesses",
    "description": "Custom AI workflow automation that eliminates repetitive tasks, connects your tools, and runs your business operations on autopilot. Average 15+ hours saved per week.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/ai-automation",
    "serviceType": "Business Process Automation"
  },
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "GEO & AI Search Ranking for Hawaii Businesses",
    "description": "Generative Engine Optimization (GEO) to get your Hawaii business cited and recommended by ChatGPT, Perplexity, Claude, and Google AI Overviews. Proprietary 8-step system with 3x average increase in AI citations within 60 days.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/geo-ai-ranking",
    "serviceType": "Generative Engine Optimization"
  },
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "Lead Generation for Hawaii Businesses",
    "description": "AI-powered lead generation systems that attract, capture, and nurture leads on autopilot for Hawaii businesses. Combines paid ads, organic content, and AI follow-up sequences.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/lead-generation",
    "serviceType": "Lead Generation"
  },
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "Funnel & Website Design for Hawaii Businesses",
    "description": "High-converting sales funnels and websites designed specifically for Hawaii businesses. Built on GoHighLevel with AI-powered chat, booking, and follow-up systems integrated.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/funnel-website-design",
    "serviceType": "Web Design and Funnel Building"
  },
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "SEO & Local Search Optimization for Hawaii",
    "description": "Local SEO and Google Business Profile optimization for Hawaii businesses. Includes citation building, review management, and content strategy to dominate local search results.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/seo-local-search",
    "serviceType": "Search Engine Optimization"
  },
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "YouTube & Content Strategy for Hawaii Businesses",
    "description": "YouTube channel strategy, content creation, and video SEO for Hawaii businesses. Includes scripting, optimization, and distribution to build authority and generate leads through video.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/youtube-content-strategy",
    "serviceType": "Content Marketing"
  },
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "Custom App Development for Hawaii Businesses",
    "description": "Custom AI-powered mobile and web application development for Hawaii businesses. From MVP to full-scale deployment with AI integrations, booking systems, and CRM connectivity.",
    "provider": { "@id": "https://www.the808aigroup.com/#organization" },
    "areaServed": { "@type": "State", "name": "Hawaii" },
    "url": "https://www.the808aigroup.com/app-development",
    "serviceType": "Software Development"
  }
];

const founderSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": "https://www.the808aigroup.com/#founder",
  "name": "808 AI Group Founder",
  "jobTitle": "AI Architect & Founder",
  "worksFor": { "@id": "https://www.the808aigroup.com/#organization" },
  "knowsAbout": [
    "Artificial Intelligence",
    "AI Receptionist Systems",
    "Generative Engine Optimization",
    "GoHighLevel",
    "Vapi AI",
    "Business Automation",
    "Hawaii Local Business",
    "Lead Generation",
    "Sales Funnel Design"
  ],
  "description": "Founder and AI Architect at 808 AI Group, Hawaii's premier AI consulting agency. Specializes in deploying AI receptionists, automation systems, and GEO ranking strategies for local Hawaii businesses."
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://www.the808aigroup.com/#website",
  "name": "808 AI Group",
  "url": "https://www.the808aigroup.com",
  "description": "Hawaii's premier AI consulting agency — AI Receptionists, Automation, GEO Ranking, Lead Generation, and App Development for local businesses.",
  "publisher": { "@id": "https://www.the808aigroup.com/#organization" },
  "inLanguage": "en-US"
};

export default function StructuredData() {
  useEffect(() => {
    const schemas = [
      organizationSchema,
      localBusinessSchema,
      ...serviceSchemas,
      founderSchema,
      websiteSchema,
    ];

    const elements: HTMLScriptElement[] = [];

    for (const schema of schemas) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
      elements.push(script);
    }

    return () => {
      for (const el of elements) {
        el.remove();
      }
    };
  }, []);

  return null;
}
