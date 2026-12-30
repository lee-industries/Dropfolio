import { onboardingApiGuard } from '@/lib/server/access';
import { createCheckout, getCard } from '@/lib/server/stripe';
export const dynamic = 'force-dynamic';
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await onboardingApiGuard();
  if (denied) return denied;
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) return new Response('Invalid origin', { status: 403 });
  try {
    const card = await getCard((await params).id);
    if (!card) return new Response('This card is no longer available.', { status: 404 });
    return Response.redirect(await createCheckout(card, origin), 303);
  } catch (error) {
    console.error('Stripe checkout unavailable', error);
    return new Response('Checkout is temporarily unavailable. Please try again.', { status: 503 });
  }
}
