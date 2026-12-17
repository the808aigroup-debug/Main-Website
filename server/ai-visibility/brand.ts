export type Brand = {
  name: string;
  logoUrl: string;
  color: string;
  accent: string;
  ink: string;
  bookingUrl: string;
  siteUrl: string;
};

function firstSet(env: NodeJS.ProcessEnv, ...keys: string[]): string {
  for (const key of keys) {
    const value = env[key]?.trim();
    if (value) return value;
  }
  return "";
}

export function getBrand(env: NodeJS.ProcessEnv = process.env): Brand {
  return {
    name: firstSet(env, "AGENCY_NAME", "NEXT_PUBLIC_AGENCY_NAME"),
    logoUrl: firstSet(env, "AGENCY_LOGO_URL", "NEXT_PUBLIC_LOGO_URL"),
    color: firstSet(env, "BRAND_COLOR", "NEXT_PUBLIC_BRAND_COLOR") || "#0A1F2D",
    accent: firstSet(env, "BRAND_ACCENT", "NEXT_PUBLIC_BRAND_ACCENT") || "#16B3A6",
    ink: firstSet(env, "BRAND_INK", "NEXT_PUBLIC_BRAND_INK") || "#0A1F2D",
    bookingUrl: firstSet(env, "BOOKING_URL", "NEXT_PUBLIC_BOOKING_URL"),
    siteUrl: firstSet(env, "AGENCY_URL", "NEXT_PUBLIC_AGENCY_URL", "APP_BASE_URL"),
  };
}
