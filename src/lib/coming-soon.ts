/** Server-owned launch switch; intentionally not a NEXT_PUBLIC variable. */
export function isComingSoon(value = process.env.COMING_SOON) {
  return value?.trim().toLowerCase() === 'true';
}

const OPEN_ROUTES = ['/contact', '/collectors-club/terms', '/coming-soon', '/sign-in', '/sign-up', '/onboarding', '/membership', '/api/billing', '/__clerk'];
const ASSET_ROUTES = ['/brand', '/highlights', '/_next', '/_vercel/insights'];
const PUBLIC_FILES = ['/favicon.ico', '/robots.txt', '/sitemap.xml', '/site.webmanifest', '/manifest.webmanifest'];
const within = (pathname: string, root: string) => pathname === root || pathname.startsWith(`${root}/`);

export function launchRouteDecision(pathname: string, enabled: boolean): 'allow' | 'redirect' | 'unavailable' {
  if (!enabled || pathname === '/api/stripe/webhook') return 'allow';
  if (OPEN_ROUTES.some(root => within(pathname, root)) || ASSET_ROUTES.some(root => within(pathname, root)) || PUBLIC_FILES.includes(pathname)) return 'allow';
  if (within(pathname, '/api') || within(pathname, '/trpc')) return 'unavailable';
  return 'redirect';
}

/** Uploaded launch art must be a local image in public/brand/. */
export function launchArtwork(value = process.env.COMING_SOON_IMAGE): string | null {
  const path = value?.trim();
  return path && /^\/brand\/[a-zA-Z0-9_-]+\.(?:avif|webp|png|jpe?g)$/i.test(path) ? path : null;
}

export const LAUNCH_DATE = { label: 'February 1, 2027', dateTime: '2027-02-01' };
