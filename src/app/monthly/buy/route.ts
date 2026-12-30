import { requireOnboardedUser } from '@/lib/server/access';
import { getMonthlyOffer } from '@/lib/server/stripe';
import { redirect } from 'next/navigation';
export const dynamic = 'force-dynamic';
export async function GET() {
  await requireOnboardedUser();
  const offer = await getMonthlyOffer();
  if (offer.state !== 'available' || !offer.url) redirect('/drops?monthly=unavailable');
  return Response.redirect(offer.url, 303);
}
