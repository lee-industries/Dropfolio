import { SignupWithTerms } from '@/components/signup-with-terms';
import { Suspense } from 'react';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
export default function AuthPage() {
  return <><SiteHeader /><main className="auth-page"><Suspense><SignupWithTerms /></Suspense></main><SiteFooter /></>;
}
