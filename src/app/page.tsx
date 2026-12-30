import { Highlights } from '@/components/highlights';
import { HomeHero } from '@/components/home-hero';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { Suspense } from 'react';
import { CollectorCorner } from '@/components/collector-corner';
export const dynamic = 'force-dynamic';
export default async function Home() {
  return <><SiteHeader /><main><HomeHero /><Highlights /><Suspense fallback={<section id="collectors-corner" className="collector-corner corner-loading" role="status">Loading Collector’s Corner…</section>}><CollectorCorner /></Suspense></main><SiteFooter /></>;
}
