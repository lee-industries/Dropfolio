import { Show } from '@clerk/nextjs';
import { DropfolioUserButton } from './clerk-profile';
import Link from 'next/link';
import { Suspense } from 'react';
export function AuthControls() {
  return <Suspense fallback={<span className="muted">Account</span>}>
    <Show when="signed-out"><Link href="/sign-in">Sign in</Link><Link href="/sign-up">Sign up</Link></Show>
    <Show when="signed-in"><Link href="/settings">Settings</Link><DropfolioUserButton /></Show>
  </Suspense>;
}
