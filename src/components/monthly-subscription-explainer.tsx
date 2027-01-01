import Link from 'next/link';
export function MonthlySubscriptionExplainer() {
  return <section id="collectors-club" className="launch-how" tabIndex={-1} aria-labelledby="collectors-club-title">
    <div className="launch-how-heading"><p className="eyebrow">Dropfolio’s app subscription</p><h2 id="collectors-club-title">Collector’s Club</h2></div>
    <div className="club-options" aria-label="Dropfolio membership options">
      <article className="club-option"><div className="club-option-heading"><h3>Rookie</h3><span>Free</span></div><p>Your free Dropfolio account. Save your favorite teams and explore the drops.</p></article>
      <article className="club-option club-option-bronze"><div className="club-option-heading"><h3>Collector’s Club Bronze</h3><span>Monthly subscription</span></div><p>Three cards selected for your favorite team, mailed each month. Free shipping included.</p><Link className="button ghost" href="/membership">Explore Bronze →</Link></article>
    </div>
    <ol className="launch-steps">
      <li><span className="launch-step-number" aria-hidden="true">01</span><div><h3>Pick your team.</h3><p>Start free as a Rookie. Choose Collector’s Club Bronze for your monthly three-card drop.</p></div></li>
      <li><span className="launch-step-number" aria-hidden="true">02</span><div><h3>We find your three cards.</h3><p>We source a custom three-card set around your favorite NFL or NBA team.</p></div></li>
      <li><span className="launch-step-number" aria-hidden="true">03</span><div><h3>Your monthly drop arrives.</h3><p>With Bronze, we pack and ship your set for free. One flat monthly fee.</p></div></li>
    </ol>
  </section>;
}
