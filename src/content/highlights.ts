import published from './highlights.json';
interface HighlightDetails {
  eyebrow?: string;
  tagline?: string;
  cards?: string[];
  game?: { label: string; result: string; summary: string; source: { href: string; label: string } };
}
export interface Highlight extends HighlightDetails {
  id: 'monthly' | 'whatnot';
  label: string;
  title: string;
  description: string;
  image: { src: string; alt: string } | null;
  link: { href: string; label: string } | null;
  featured: boolean;
  monthlyOffer?: { productId: string; paymentLinkId: string };
}
interface PublicSnapshot extends HighlightDetails { monthlyOffer?: { productId: string; paymentLinkId: string }; title: string; description: string; image: { src: string; alt: string } | null }
const snapshots = published as { monthly: PublicSnapshot | null; whatnot: PublicSnapshot | null };
export const highlights: Highlight[] = (['monthly', 'whatnot'] as const).map(id => {
  const snapshot = snapshots[id];
  return {
    id,
    label: id === 'monthly' ? 'Monthly highlight' : 'Whatnot highlight of the week',
    title: snapshot?.title ?? (id === 'monthly' ? 'This month’s spotlight.' : 'From the live table.'),
    description: snapshot?.description ?? (id === 'monthly' ? 'Our next featured card or collection will appear here.' : 'Our next weekly inventory spotlight will appear here.'),
    image: snapshot?.image ?? null,
    eyebrow: snapshot?.eyebrow,
    tagline: snapshot?.tagline,
    cards: snapshot?.cards,
    game: snapshot?.game,
    link: null,
    featured: Boolean(snapshot),
    monthlyOffer: snapshot?.monthlyOffer,
  };
});

export const monthlyHighlight = highlights.find(highlight => highlight.id === 'monthly')!;
export const whatnotHighlight = highlights.find(highlight => highlight.id === 'whatnot')!;
