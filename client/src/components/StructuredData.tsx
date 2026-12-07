import { useEffect } from "react";
import { useBrand } from "@/brand/BrandProvider";

/**
 * Organization schema from the snapshot brand.
 * No ratings, no headcount, no phone, and no claims this demo cannot stand behind.
 */
export default function StructuredData() {
  const brand = useBrand();

  useEffect(() => {
    const origin = brand.siteUrl || (typeof window !== "undefined" ? window.location.origin : "");
    const organization: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: brand.name,
      legalName: brand.legalName,
      slogan: brand.tagline,
      description: brand.heroBody,
      url: origin || undefined,
    };
    if (brand.email.endsWith(".example")) {
      organization.email = undefined;
    } else if (brand.email) {
      organization.email = brand.email;
    }
    const services = brand.offers.map((offer) => ({
      "@context": "https://schema.org",
      "@type": "Service",
      name: offer.name,
      description: offer.summary,
      provider: { "@type": "Organization", name: brand.name },
      url: origin ? `${origin.replace(/\/$/, "")}/offers/${offer.slug}` : `/offers/${offer.slug}`,
    }));
    const elements: HTMLScriptElement[] = [];
    for (const schema of [organization, ...services]) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-snapshot-brand", "1");
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
      elements.push(script);
    }
    return () => {
      elements.forEach((node) => node.remove());
    };
  }, [brand]);

  return null;
}
