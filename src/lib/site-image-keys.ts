/** Client-safe site image constants (no DB imports). Keys stored in CmsSiteAsset (and form field names). */
export const SITE_IMAGE_KEYS = [
  "hero-desktop",
  "hero-mobile",
  "dress-style-1",
  "dress-style-2",
  "dress-style-3",
  "dress-style-4",
] as const;

export type SiteImageKey = (typeof SITE_IMAGE_KEYS)[number];

export const DEFAULT_SITE_IMAGE_URLS: Record<SiteImageKey, string> = {
  "hero-desktop": "/images/header-homepage.png",
  "hero-mobile": "/images/header-res-homepage.png",
  "dress-style-1": "/images/dress-style-1.png",
  "dress-style-2": "/images/dress-style-2.png",
  "dress-style-3": "/images/dress-style-3.png",
  "dress-style-4": "/images/dress-style-4.png",
};
