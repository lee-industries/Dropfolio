import { SupportContact } from '@/components/support-contact';
import { requireOnboardedUser } from '@/lib/server/access';
import { notFound } from 'next/navigation';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { formatPrice } from '@/lib/catalog';
import { getCard } from '@/lib/server/stripe';
export const dynamic = 'force-dynamic';
export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOnboardedUser();
  const card = await getCard((await params).id);
  if (!card) notFound();
  return <><SiteHeader /><main className="drop-page"><a className="back" href="/drops">← View drops</a><div className="drop-layout"><div className="gallery">{card.images.map((image, i) => <img key={image} src={image} alt={`${card.title} — photo ${i + 1}`} />)}</div><aside><p className="eyebrow">{card.kind === 'collection' ? `${card.cardCount ?? 'Multi'}-card collection` : 'Single card'}</p><h1>{card.title}</h1><p className="description">{card.description}</p><section className="panel"><h2>{formatPrice(card)}</h2><form method="post" action={`/drops/${card.id}/buy`}><button className="button wide" type="submit">Buy on Stripe</button></form><p className="fine">Complete your purchase securely on Stripe. Flat-rate shipping is added at checkout.</p><SupportContact /></section></aside></div></main><SiteFooter /></>;
}
