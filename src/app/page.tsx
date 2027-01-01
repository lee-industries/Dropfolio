import { Suspense } from 'react';
import { HomeCollectorsClub } from '@/components/home-collectors-club';
import { Highlights } from '@/components/highlights';
import { HomeHero } from '@/components/home-hero';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { MonthlySubscriptionExplainer } from '@/components/monthly-subscription-explainer';
export const dynamic = 'force-dynamic';
export default async function Home() {
  return <><SiteHeader /><main><HomeHero /><Highlights /><Suspense fallback={<MonthlySubscriptionExplainer membership="loading" />}><HomeCollectorsClub /></Suspense></main><SiteFooter /></>;
}
