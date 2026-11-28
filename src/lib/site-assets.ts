import prisma from "@/lib/prisma";

import {
  DEFAULT_SITE_IMAGE_URLS as DEFAULT_URLS,
  SITE_IMAGE_KEYS,
  type SiteImageKey,
} from "@/lib/site-image-keys";

export { SITE_IMAGE_KEYS, type SiteImageKey };

export type HomepageVisuals = {
  heroDesktop: string;
  heroMobile: string;
  dressStyle: [string, string, string, string];
};

export async function getHomepageVisuals(): Promise<HomepageVisuals> {
  const rows = await prisma.cmsSiteAsset.findMany({
    where: { key: { in: [...SITE_IMAGE_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.imageUrl]));

  const url = (k: SiteImageKey) => map.get(k)?.trim() || DEFAULT_URLS[k];

  return {
    heroDesktop: url("hero-desktop"),
    heroMobile: url("hero-mobile"),
    dressStyle: [
      url("dress-style-1"),
      url("dress-style-2"),
      url("dress-style-3"),
      url("dress-style-4"),
    ],
  };
}

export function defaultSiteImageUrl(key: SiteImageKey): string {
  return DEFAULT_URLS[key];
}
