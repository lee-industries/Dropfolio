import { SignIn } from '@clerk/nextjs';
import { Suspense } from 'react';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
export default function AuthPage() {
  return <><SiteHeader /><main className="auth-page"><Suspense><SignIn /></Suspense></main><SiteFooter /></>;
}
