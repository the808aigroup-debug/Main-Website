export type SaltyService = {
  slug: string;
  name: string;
  column: "photo" | "motion";
  summary: string;
  badge?: string;
  icon: string;
  confirm?: string;
  source: string;
};

/** Services named on saltytrades.com, plus items only implied elsewhere and marked confirm. */
export const SALTY_SERVICES: SaltyService[] = [
  {
    slug: "listing-photography",
    name: "Listing photography",
    column: "photo",
    summary: "Magazine-style photos for a real estate listing.",
    badge: "MOST POPULAR",
    icon: "📷",
    source: "saltytrades.com/real-estate-1",
  },
  {
    slug: "vacation-rentals",
    name: "Vacation rental photos",
    column: "photo",
    summary: "Photos aimed at how a rental is booked and shown.",
    icon: "🏡",
    source: "saltytrades.com/vacation-rentals",
  },
  {
    slug: "interior-design",
    name: "Interior design photos",
    column: "photo",
    summary: "Still photography for interiors and design work.",
    icon: "🪑",
    source: "saltytrades.com/interior-design",
  },
  {
    slug: "architecture",
    name: "Architecture photos",
    column: "photo",
    summary: "Architectural imagery of a building or space.",
    icon: "🏛️",
    source: "saltytrades.com/architecture",
  },
  {
    slug: "property-video",
    name: "Property video and reels",
    column: "motion",
    summary: "Cinematic property video, including short cuts for social.",
    icon: "🎬",
    source: "saltytrades.com/property-videos",
  },
  {
    slug: "realtor-promotion",
    name: "Branded agent video",
    column: "motion",
    summary: "Promotion video for a REALTOR. Branded cut details are [CONFIRM].",
    icon: "🎙️",
    confirm: "Branded vs unbranded deliverables",
    source: "saltytrades.com/realtor-promotion",
  },
  {
    slug: "aerial-drone",
    name: "Aerial drone",
    column: "motion",
    summary: "Aerial stills and flyovers. [CONFIRM] where flights are allowed.",
    icon: "🚁",
    confirm: "Dedicated drone page was not on saltytrades.com; aerial drone is named on the company LinkedIn",
    source: "Salty Trades LLC LinkedIn",
  },
  {
    slug: "virtual-tour",
    name: "Virtual tour",
    column: "motion",
    summary: "A walkthrough tour. [CONFIRM] if this is a Zillow 360 tour.",
    badge: "CONFIRM",
    icon: "🔄",
    confirm: "Zillow 360 product name",
    source: "LinkedIn lists virtual tours; Zillow 360 was not on saltytrades.com",
  },
];

export const PHOTO_COLUMN = SALTY_SERVICES.filter((item) => item.column === "photo");
export const MOTION_COLUMN = SALTY_SERVICES.filter((item) => item.column === "motion");
