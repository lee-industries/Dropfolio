import Link from 'next/link';
export type ClubMembershipView = 'guest' | 'rookie' | 'bronze' | 'attention' | 'unavailable' | 'loading';
export function MonthlySubscriptionExplainer({ membership = 'guest', comingSoon = false }: { membership?: ClubMembershipView; comingSoon?: boolean }) {
  const rookieActive = membership === 'rookie' || membership === 'attention';
  const bronzeActive = membership === 'bronze';
  return <section id="collectors-club" className="launch-how" tabIndex={-1} aria-labelledby="collectors-club-title">
    <div className="launch-how-heading"><p className="eyebrow">Dropfolio’s app subscription</p><h2 id="collectors-club-title">Collector’s Club</h2></div>
    {membership === 'loading' && <p className="fine" role="status">Checking your membership…</p>}
    {membership === 'unavailable' && <p className="fine" role="status">We couldn’t confirm your plan right now. View your membership to check.</p>}
    <div className="club-options" aria-label="Dropfolio membership options">
      <article className={`club-option${rookieActive ? ' club-option-active' : ''}`} data-current-plan={rookieActive} aria-label={rookieActive ? 'Rookie, your current plan' : 'Rookie'}>
        <div className="club-option-heading"><h3>Rookie</h3><span>Free</span></div>
        {rookieActive && <span className="club-plan-status"><span aria-hidden="true">✓</span> Your current plan</span>}
        <p>Your free Dropfolio account. Save your favorite teams and explore the drops.</p>
        {membership === 'guest' && <Link className="button ghost" href="/sign-up">Create free account →</Link>}
      </article>
      <article className={`club-option club-option-bronze${bronzeActive ? ' club-option-active' : ''}`} data-current-plan={bronzeActive} aria-label={bronzeActive ? 'Collector’s Club Bronze, your current plan' : 'Collector’s Club Bronze'}>
        <div className="club-option-heading"><h3>Collector’s Club Bronze</h3><span>Monthly subscription</span></div>
        {bronzeActive && <span className="club-plan-status"><span aria-hidden="true">✓</span> Your current plan</span>}
        <p>Three cards selected for your favorite team, mailed each month. Free shipping included.</p>
        {comingSoon ? <button className="button ghost" type="button" disabled>Coming soon</button> : bronzeActive ? <form action="/api/billing/portal" method="post"><button className="button ghost" type="submit">Manage billing ↗</button></form>
          : membership !== 'loading' && <Link className={`button${membership === 'unavailable' ? ' ghost' : ''}`} href="/membership">{membership === 'rookie' ? 'Upgrade to Bronze →' : membership === 'attention' ? 'Resolve billing →' : membership === 'unavailable' ? 'View membership →' : 'Explore Bronze →'}</Link>}
      </article>
    </div>
    <ol className="launch-steps">
      <li><span className="launch-step-number" aria-hidden="true">01</span><div><h3>Pick your team.</h3><p>Start free as a Rookie. Choose Collector’s Club Bronze for your monthly three-card drop.</p></div></li>
      <li><span className="launch-step-number" aria-hidden="true">02</span><div><h3>We find your three cards.</h3><p>We source a custom three-card set around your favorite NFL or NBA team.</p></div></li>
      <li><span className="launch-step-number" aria-hidden="true">03</span><div><h3>Your monthly drop arrives.</h3><p>With Bronze, we pack and ship your set for free. One flat monthly fee.</p></div></li>
    </ol>
  </section>;
}
