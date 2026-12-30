import { monthlyHighlight, whatnotHighlight } from '@/content/highlights';
import { getMonthlyOffer } from '@/lib/server/stripe';
import { HighlightsView } from './highlights-view';
export async function Highlights() {
  return <HighlightsView monthly={monthlyHighlight} weekly={whatnotHighlight} offer={await getMonthlyOffer()} />;
}
