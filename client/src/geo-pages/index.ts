// Auto-generated index of all GEO page data

import { pageData as ai_receptionist } from "./ai-receptionist";
import { pageData as ai_automation } from "./ai-automation";
import { pageData as geo_ai_ranking } from "./geo-ai-ranking";
import { pageData as app_development } from "./app-development";
import { pageData as funnel_website_design } from "./funnel-website-design";
import { pageData as lead_generation } from "./lead-generation";
import { pageData as seo_local_search } from "./seo-local-search";
import { pageData as youtube_content_strategy } from "./youtube-content-strategy";
import { pageData as hawaii_ai_faq } from "./hawaii-ai-faq";
import { pageData as ai_for_hawaii_restaurants } from "./ai-for-hawaii-restaurants";
import { pageData as ai_for_hawaii_law_firms } from "./ai-for-hawaii-law-firms";
import { pageData as ai_for_hawaii_contractors } from "./ai-for-hawaii-contractors";
import { pageData as ai_for_hawaii_real_estate } from "./ai-for-hawaii-real-estate";
import { pageData as ai_for_hawaii_tourism } from "./ai-for-hawaii-tourism";
import { pageData as ai_receptionist_challenge } from "./ai-receptionist-challenge";

export interface GeoPageData {
  slug: string;
  route: string;
  title: string;
  metaDescription: string;
  css: string;
  jsonLd: any[];
  bodyHtml: string;
}

export const geoPages: GeoPageData[] = [
  ai_receptionist,
  ai_automation,
  geo_ai_ranking,
  app_development,
  funnel_website_design,
  lead_generation,
  seo_local_search,
  youtube_content_strategy,
  hawaii_ai_faq,
  ai_for_hawaii_restaurants,
  ai_for_hawaii_law_firms,
  ai_for_hawaii_contractors,
  ai_for_hawaii_real_estate,
  ai_for_hawaii_tourism,
  ai_receptionist_challenge,
];

export const geoPageMap: Record<string, GeoPageData> = Object.fromEntries(
  geoPages.map(p => [p.route, p])
);
