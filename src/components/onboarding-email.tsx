'use client';
import { useReverification, useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
type EmailResource = NonNullable<ReturnType<typeof useUser>['user']>['emailAddresses'][number];
function errorMessage(error: unknown) {
  const clerkError = error as { errors?: { longMessage?: string; message?: string }[] };
  return clerkError.errors?.[0]?.longMessage ?? clerkError.errors?.[0]?.message ?? 'We couldn’t verify your email. Please try again.';
}
export function OnboardingEmail({ initialEmail = '' }: { initialEmail?: string }) {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [address, setAddress] = useState<EmailResource | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown(value => value - 1), 1000); return () => clearTimeout(timer); }, [cooldown]);
  const createEmail = useReverification(async (value: string) => {
    if (!user) throw Error('Sign in to continue.');
    return user.createEmailAddress({ email: value });
  });
  const makePrimary = useReverification(async (id: string) => {
    if (!user) throw Error('Sign in to continue.');
    return user.update({ primaryEmailAddressId: id });
  });
  async function finish(verified: EmailResource) {
    if (!user || verified.verification.status !== 'verified') throw Error('Verify your email before continuing.');
    if (user.primaryEmailAddressId !== verified.id) {
      const updated = await makePrimary(verified.id);
      if (!updated || updated.primaryEmailAddressId !== verified.id) throw Error('Primary email update was canceled.');
    }
    await user.reload();
    router.refresh();
  }
  return <><p className="eyebrow">Welcome to Dropfolio</p><h1>Confirm your email.</h1><section className="profile-panel"><p>We need a verified email for your account and order updates.</p>
    {!address ? <form onSubmit={async event => {
      event.preventDefault(); if (!user || busy) return; setBusy(true); setError('');
      try {
        const value = email.trim();
        const existing = user.emailAddresses.find(item => item.emailAddress.toLowerCase() === value.toLowerCase());
        const next = existing ?? await createEmail(value);
        if (!next) throw Error('Email update was canceled.');
        if (next.verification.status === 'verified') await finish(next);
        else { await next.prepareVerification({ strategy: 'email_code' }); setAddress(next); setCooldown(30); }
      } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
    }}><label>Email address<input type="email" name="email" autoComplete="email" required maxLength={254} value={email} disabled={busy} onChange={event => setEmail(event.target.value)} /></label><button className="button" disabled={!isLoaded || !user || busy || !email.trim()}>{busy ? 'Continuing…' : 'Continue with this email'}</button></form> : <form onSubmit={async event => {
      event.preventDefault(); if (busy) return; setBusy(true); setError('');
      try { const verified = await address.attemptVerification({ code: code.trim() }); await finish(verified); }
      catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
    }}><p className="fine">Enter the verification code sent to {address.emailAddress}.</p><label>Verification code<input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} value={code} disabled={busy} onChange={event => setCode(event.target.value)} /></label><div className="wizard-actions"><button className="button" disabled={busy || !code.trim()}>{busy ? 'Verifying…' : 'Verify & continue'}</button><button className="button ghost" type="button" disabled={busy || cooldown > 0} onClick={async () => { setBusy(true); setError(''); try { await address.prepareVerification({ strategy: 'email_code' }); setCooldown(30); } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); } }}>{cooldown ? `Resend in ${cooldown}s` : 'Resend code'}</button><button className="link" type="button" disabled={busy} onClick={() => { setAddress(null); setCode(''); setError(''); }}>Use a different email</button></div></form>}
    {error && <p className="notice error" role="alert">{error}</p>}
  </section></>;
}
