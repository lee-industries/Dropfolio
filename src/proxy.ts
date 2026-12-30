import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { isComingSoon, launchRouteDecision } from '@/lib/coming-soon';

export default clerkMiddleware((_auth, request) => {
  const decision = launchRouteDecision(request.nextUrl.pathname, isComingSoon());
  if (decision === 'unavailable') return NextResponse.json(
    { error: 'Dropfolio launches February 1. The store is coming soon.', comingSoonUrl: '/coming-soon' },
    { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
  );
  if (decision === 'redirect') {
    const target = new URL('/coming-soon', request.url);
    // Discard storefront query strings and never replay a store POST on the launch page.
    const response = NextResponse.redirect(target, ['GET', 'HEAD'].includes(request.method) ? 307 : 303);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
});

export const config = {
  // Match dotted product slugs too; a file extension must not bypass the launch gate.
  // Actual public assets and Clerk callback paths pass through the gate above.
  matcher: ['/((?!_next/static|_next/image).*)'],
};
