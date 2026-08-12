import { getPublishedCategories } from './manifest';

export interface NavigationItem {
  key: string;
  path: string;
  icon: string;
  isContentType: true;
  order?: number;
}

export const NAVIGATION_CONFIG: NavigationItem[] = getPublishedCategories().map((category) => ({
  key: category.key,
  path: category.path,
  icon: category.icon,
  isContentType: true,
  order: category.order,
}));

export const CONTENT_TYPES: string[] = NAVIGATION_CONFIG.map((item) => item.key);

export const NAV_BY_KEY: Record<string, NavigationItem> = Object.fromEntries(
  NAVIGATION_CONFIG.map((item) => [item.key, item]),
);
