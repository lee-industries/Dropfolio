import test from 'node:test';
import assert from 'node:assert/strict';
import { isComingSoon, launchRouteDecision, launchArtwork } from '../src/lib/coming-soon';

test('launch mode is explicit, tolerates env casing, and defaults to disabled', () => {
  for (const value of ['', 'false', '0', '1', 'yes']) assert.equal(isComingSoon(value), false);
  for (const value of ['true', 'TRUE', ' true ']) assert.equal(isComingSoon(value), true);
});

test('prelaunch leaves sign-in, signup, verification callbacks, and onboarding actions open', () => {
  for (const path of ['/coming-soon', '/sign-up', '/sign-up/verify-email-address', '/sign-up/sso-callback', '/sign-in/factor-one', '/onboarding', '/__clerk/v1/client']) assert.equal(launchRouteDecision(path, true), 'allow', path);
});

test('prelaunch gates storefront, checkout, settings, alternate slugs, and API access for every user', () => {
  for (const path of ['/', '/drops', '/shop', '/drops/card-one', '/drops/card.png', '/drops/card-one/buy', '/monthly/buy', '/blog', '/blog/article', '/settings', '/account', '/sign-up-extra', '/coming-soon-extra']) assert.equal(launchRouteDecision(path, true), 'redirect', path);
  for (const path of ['/api', '/api/me/suggestions', '/api/me/preferences', '/api/shop/card/buy', '/trpc/store']) assert.equal(launchRouteDecision(path, true), 'unavailable', path);
});

test('assets stay available and disabling the flag restores all original routing', () => {
  for (const path of ['/brand/dropfolio-profile.jpg', '/brand/launch.webp', '/highlights/inventory.jpg', '/_next/static/chunks/app.js', '/_next/image', '/favicon.ico', '/robots.txt']) assert.equal(launchRouteDecision(path, true), 'allow', path);
  for (const path of ['/', '/drops', '/api/me/suggestions', '/onboarding', '/settings']) assert.equal(launchRouteDecision(path, false), 'allow', path);
});

test('launch art accepts local brand images and rejects external URLs or traversal', () => {
  assert.equal(launchArtwork('/brand/launch.webp'), '/brand/launch.webp');
  assert.equal(launchArtwork(' /brand/launch-image.JPG '), '/brand/launch-image.JPG');
  for (const value of ['', 'https://example.com/launch.jpg', '//example.com/launch.jpg', '/brand/../secret.png', '/brand/image.svg', '/api/image.jpg']) assert.equal(launchArtwork(value), null);
});

test('analytics endpoints remain available during launch mode without opening other routes', () => {
  for (const path of ['/_vercel/insights/script.js', '/_vercel/insights/view', '/_vercel/insights/event']) assert.equal(launchRouteDecision(path, true), 'allow');
  assert.equal(launchRouteDecision('/_vercel/insights-extra', true), 'redirect');
});
