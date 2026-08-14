import { siteManifest } from './manifest';

export interface SiteConfig {
  name: string;
  shortName: string;
  description: string;
  domain: string;
  tagline: string;
  legalNotice: string;
  contactEmail: string;
  social: {
    official: string;
    discord?: string;
    youtube?: string;
    twitter?: string;
    reddit?: string;
  };
  game: {
    name: string;
    platform: string;
    developer: string;
    genre: string;
    releaseDate?: string;
  };
  ogImageWidth: number;
  ogImageHeight: number;
}

export const site: SiteConfig = {
  name: siteManifest.site.name,
  shortName: siteManifest.site.shortName,
  description: siteManifest.site.description,
  domain: siteManifest.site.domain,
  tagline: siteManifest.site.tagline,
  legalNotice: siteManifest.site.legalNotice,
  contactEmail: siteManifest.site.contactEmail,
  social: siteManifest.site.social,
  game: {
    name: siteManifest.site.gameName,
    ...siteManifest.site.game,
  },
  ogImageWidth: siteManifest.site.ogImage.width,
  ogImageHeight: siteManifest.site.ogImage.height,
};

export const siteUrl: string = (process.env.SITE_URL || `https://${site.domain}`).replace(
  /\/$/,
  '',
);
