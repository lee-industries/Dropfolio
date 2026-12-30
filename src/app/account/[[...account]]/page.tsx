import { requireOnboardedUser } from '@/lib/server/access';
import Link from 'next/link';
import { DropfolioAccountProfile } from '@/components/clerk-profile';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
export const dynamic = 'force-dynamic';
export default async function AccountPage() {
  await requireOnboardedUser();
  return <><SiteHeader /><main className="account-page"><Link href="/settings">← Profile & settings</Link><h1>Your account</h1><DropfolioAccountProfile /></main><SiteFooter /></>;
}
